<?php
/* Reçoit les demandes d'appel d'ARZA Studio (hébergement avec PHP). GET : heures déjà prises, sans aucune donnée personnelle. POST : nouvelle demande.
   À côté de ce fichier, créer rdv-config.php : <?php return ['mail' => '…', 'dossier' => '/chemin/hors/du/site']; */
header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');
function fin(int $code, array $d): never { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
$conf = is_file(__DIR__ . '/rdv-config.php') ? require __DIR__ . '/rdv-config.php' : fin(503, ['erreur' => 'réglages absents']);
$dos = $conf['dossier']; if (!is_dir($dos) && !mkdir($dos, 0700, true)) fin(500, ['erreur' => 'dossier']);
date_default_timezone_set('Europe/Paris');
$semaine = ['12:00', '12:30', '13:00', '13:30', '17:30', '18:00', '18:30', '19:00']; $samedi = ['10:00', '10:30', '11:00', '11:30', '12:00'];
$f = fopen($dos . '/rdv.json', 'c+'); if (!$f) fin(500, ['erreur' => 'fichier']); flock($f, LOCK_EX);
$t = json_decode(stream_get_contents($f) ?: '', true) ?: ['rdv' => [], 'essais' => []]; $auj = date('Y-m-d'); $limite = date('Y-m-d', strtotime('-30 days'));
$avant = count($t['rdv']); $t['rdv'] = array_values(array_filter($t['rdv'], fn($r) => $r['jour'] >= $limite)); $t['essais'] = array_filter($t['essais'], fn($l) => max($l) > time() - 3600);
$pris = function () use (&$t, $auj) { $p = []; foreach ($t['rdv'] as $r) if ($r['jour'] >= $auj) $p[$r['jour']][] = $r['heure']; return (object) $p; };
$garde = function () use ($f, &$t) { ftruncate($f, 0); rewind($f); fwrite($f, json_encode($t, JSON_UNESCAPED_UNICODE)); fflush($f); };
if ($_SERVER['REQUEST_METHOD'] === 'GET') { if ($avant > count($t['rdv'])) $garde(); fin(200, ['pris' => $pris()]); }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fin(405, ['erreur' => 'méthode']);
$d = json_decode(file_get_contents('php://input', false, null, 0, 4000) ?: '', true); if (!is_array($d)) fin(400, ['erreur' => 'demande illisible']);
$v = fn(string $k, int $n) => mb_substr(trim(preg_replace('/[\x00-\x1F\x7F]+/u', ' ', is_string($d[$k] ?? null) ? $d[$k] : '') ?? ''), 0, $n);
if ($v('site', 10) !== '') fin(200, ['ok' => true]);
$ip = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . __FILE__); $t['essais'][$ip] = array_values(array_filter($t['essais'][$ip] ?? [], fn($h) => $h > time() - 3600)); $t['essais'][$ip][] = time();
if (count($t['essais'][$ip]) > 6) { $garde(); fin(429, ['erreur' => 'trop de demandes']); }
$jour = $v('jour', 10); $heure = $v('heure', 5); $tel = $v('tel', 24); $dt = DateTime::createFromFormat('!Y-m-d', $jour);
if (!$dt || $dt->format('Y-m-d') !== $jour || $jour <= $auj || $jour > date('Y-m-d', strtotime('+90 days'))) fin(400, ['erreur' => 'jour']);
$j = (int) $dt->format('N'); if (!in_array($heure, $j < 6 ? $semaine : ($j === 6 ? $samedi : []), true)) fin(400, ['erreur' => 'heure']);
if (!preg_match('/^[+\d][\d\s.()\-]{7,}$/', $tel) || strlen(preg_replace('/\D/', '', $tel)) < 9) fin(400, ['erreur' => 'numéro']);
foreach ($t['rdv'] as $r) if ($r['jour'] === $jour && $r['heure'] === $heure) { $garde(); fin(409, ['pris' => $pris()]); }
$t['rdv'][] = ['jour' => $jour, 'heure' => $heure, 'tel' => $tel, 'metier' => $v('metier', 60), 'vu' => $v('vu', 40), 'recu' => date('c')]; $garde(); flock($f, LOCK_UN);
$corps = "Appel demandé : " . $dt->format('d/m/Y') . " à $heure\nNuméro : $tel\nMétier : " . ($v('metier', 60) ?: 'pas dit') . "\nSite regardé : " . ($v('vu', 40) ?: 'aucun') . "\n";
$parti = @mail($conf['mail'], '=?UTF-8?B?' . base64_encode("Appel $jour $heure") . '?=', $corps, "Content-Type: text/plain; charset=utf-8\r\nMIME-Version: 1.0");
if (!$parti) error_log('rdv.php : e-mail non parti, demande gardée dans rdv.json');
fin(200, ['ok' => true]);
