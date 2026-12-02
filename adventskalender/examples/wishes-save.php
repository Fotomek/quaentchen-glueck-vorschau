<?php
/**
 * Beispiel: Wünsche entgegennehmen (STRATO, PHP).
 * NICHT live. Speichert JSON außerhalb des Webroots.
 *
 * Anpassung: $dataFile auf einen Pfad AUSSERHALB des öffentlichen Ordners setzen,
 * z. B. /pfad/ausserhalb/webroot/qg-wuensche.json
 * Diesen Endpunkt in inhalte.json unter wishes.endpoint eintragen, sobald er
 * geschützt und getestet ist (Rate-Limit, CSRF, Validierung, Einwilligung).
 */
header('Content-Type: application/json; charset=utf-8');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  http_response_code(405);
  echo json_encode(['error' => 'Nur POST']);
  exit;
}

$dataFile = dirname(__DIR__, 3) . '/daten-ausserhalb-webroot/qg-wuensche.json'; // Beispielpfad, anpassen
$body = json_decode(file_get_contents('php://input'), true);
if (!is_array($body)) {
  http_response_code(400);
  echo json_encode(['error' => 'Kein JSON']);
  exit;
}

$text = trim((string)($body['text'] ?? $body['wunsch'] ?? ''));
if ($text === '' || mb_strlen($text) > 200) {
  http_response_code(400);
  echo json_encode(['error' => 'Wunsch fehlt oder ist zu lang']);
  exit;
}
if (empty($body['consent'])) {
  http_response_code(400);
  echo json_encode(['error' => 'Einwilligung fehlt']);
  exit;
}

$eintrag = [
  'id' => bin2hex(random_bytes(8)),
  'text' => $text,
  'vorname' => mb_substr(trim((string)($body['vorname'] ?? '')), 0, 80),
  'instagram' => mb_substr(trim((string)($body['instagram'] ?? '')), 0, 80),
  'consent' => true,
  'created' => gmdate('c'),
  'status' => 'neu'
];

/* Speichern bewusst nicht aktiv: Ordner und Rechte müssen erst feststehen.
   if (!is_dir(dirname($dataFile))) { mkdir(dirname($dataFile), 0700, true); }
   ... flock, anhängen, json_encode ...
*/
http_response_code(501);
echo json_encode([
  'error' => 'Beispielendpunkt, speichert noch nicht.',
  'hint' => 'Pfad ausserhalb des Webroots setzen, dann schreiben aktivieren.'
]);
