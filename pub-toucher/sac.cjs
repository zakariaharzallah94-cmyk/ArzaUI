// Construit public/sac-pub.js à partir du sac du site (portfolio-sites/boxe/src/sac.js) : même cuir, mais pose et rendu pilotés image par image
const fs=require('fs'),M='/home/user/ArzaUI/bois-labbe/node_modules/',es=require(M+'esbuild');let s=fs.readFileSync('/home/user/ArzaUI/portfolio-sites/boxe/src/sac.js','utf8');
const r=(a,b)=>{if(s.split(a).length!==2)throw a;s=s.replace(a,b)};
r("suivi: null };","suivi: null, G: { S, C, R, pivot, corps, U, corp, mur, so, HP, HT, RA, Plane, Vector3, pts, chaine: q => q } };");
r("BackSide } from 'three'","BackSide, Plane } from 'three'");
r("reveille = () => { if (!va_ &&","reveille = () => { if (0 &&");r("const LC = 7;","const LC = .5;");r("nœud.y + LC, 0), 84)","nœud.y + LC, 0), 6)");
r("antialias: true,","antialias: true, preserveDrawingBuffer: true,");
es.buildSync({stdin:{contents:s,resolveDir:'/home/user/ArzaUI/bois-labbe',loader:'js'},bundle:true,minify:true,format:'iife',outfile:'public/sac-pub.js'});console.log('ok',fs.statSync('public/sac-pub.js').size)
