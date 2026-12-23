"""Lance un module de UniRig sans carte graphique. Usage (depuis le dossier unirig) : rig_cpu.py <run.py | module> [arguments]"""
import os, sys, types, runpy
os.environ.setdefault('HF_HOME', '/home/user/outils3d/hf'); os.environ.setdefault('WANDB_MODE', 'disabled')
import torch, yaml
import torch.nn as nn, torch.nn.functional as F

def varlen(qkv, bornes, max_seqlen=None, dropout_p=0., softmax_scale=None, **_):
    q, k, v = qkv.float().unbind(1)
    sortie = []
    b = bornes.tolist()
    for a, z in zip(b[:-1], b[1:]):
        x = [t[a:z].transpose(0, 1).unsqueeze(0) for t in (q, k, v)]
        sortie.append(F.scaled_dot_product_attention(*x, scale=softmax_scale)[0].transpose(0, 1))
    return torch.cat(sortie)

class MHA(nn.Module):
    def __init__(self, embed_dim, num_heads, cross_attn=False, **_):
        super().__init__()
        assert cross_attn
        self.h = num_heads
        self.Wq, self.Wkv, self.out_proj = nn.Linear(embed_dim, embed_dim), nn.Linear(embed_dim, 2 * embed_dim), nn.Linear(embed_dim, embed_dim)
    def forward(self, x, x_kv=None, key_padding_mask=None, **_):
        B, N, C = x.shape
        q = self.Wq(x).view(B, N, self.h, -1).transpose(1, 2)
        k, v = self.Wkv(x_kv).view(B, x_kv.shape[1], 2, self.h, -1).permute(2, 0, 3, 1, 4)
        m = None if key_padding_mask is None else key_padding_mask[:, None, None, :].bool()
        return self.out_proj(F.scaled_dot_product_attention(q, k, v, attn_mask=m).transpose(1, 2).reshape(B, N, C))

fa, mo, mh = (types.ModuleType(n) for n in ('flash_attn', 'flash_attn.modules', 'flash_attn.modules.mha'))
fa.flash_attn_varlen_qkvpacked_func, mh.MHA, fa.modules, mo.mha = varlen, MHA, mo, mh
fa.__version__ = '0'
_lire = yaml.safe_load
def lire(f):
    d = _lire(f)
    if isinstance(d, dict):
        if 'trainer' in d: d['trainer'].update(accelerator='cpu', precision='32-true')
        if isinstance(d.get('llm'), dict): d['llm']['_attn_implementation'] = 'sdpa'
        if os.environ.get('RIG_FAISCEAUX') and 'generate_kwargs' in d: d['generate_kwargs']['num_beams'] = int(os.environ['RIG_FAISCEAUX'])
    return d
yaml.safe_load = lire
import lightning, transformers.models.opt.modeling_opt
import box, collections
torch.serialization.add_safe_globals([box.box.Box, box.box_list.BoxList])
sys.modules.update({'flash_attn': fa, 'flash_attn.modules': mo, 'flash_attn.modules.mha': mh})
import spconv.pytorch.ops as ops
# La version processeur de spconv se trompe sur ~2 % des points et refuse le biais : calcul refait ici, vérifié contre une convolution dense.
def conv_cpu(features, filters, indice_pairs, indice_pair_num, num_activate_out, inverse=False, subm=False, *a, bias=None, act_type=None, **k):
    assert subm and not inverse and (act_type is None or int(act_type) == 0)
    w = filters.reshape(filters.shape[0], -1, filters.shape[-1]).float(); x = features.float()
    milieu = w.shape[1] // 2
    y = x @ w[:, milieu].T
    nb = indice_pair_num.tolist()
    for i in range(w.shape[1]):
        n = nb[min(i, w.shape[1] - 1 - i)]
        if i != milieu and n:
            e, o = indice_pairs[0, i, :n].long(), indice_pairs[1, i, :n].long()
            y.index_add_(0, o, x[e] @ w[:, i].T)
    if bias is not None: y = y + bias
    return y.to(features.dtype)
ops.indice_conv = conv_cpu
sys.path.insert(0, os.getcwd()); sys.argv = sys.argv[1:]
c = sys.argv[0]
runpy.run_path(c, run_name='__main__') if c.endswith('.py') else runpy.run_module(c, run_name='__main__', alter_sys=True)
