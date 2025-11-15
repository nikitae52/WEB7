<?php
header('Content-Type: application/json');

$immediateFile = 'events_immediate.log';
$batchFile = 'events_batch.log';

// Масив для зберігання результатів, має дві секції: негайні та пакетні події
$results = [
    'immediate' => [],
    'batch' => []
];

// Читаємо негайні лог та записовуємо у результати
if (file_exists($immediateFile)) {
    $lines = file($immediateFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        $results['immediate'][] = json_decode($line, true);
    }
}

// Читаємо пакетні лог та записовуємо у результати
if (file_exists($batchFile)) {
    $lines = file($batchFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        $results['batch'][] = json_decode($line, true);
    }
}
// Повертаємо всі зібрані події у форматі JSON
echo json_encode($results);
?>