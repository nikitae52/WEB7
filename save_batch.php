<?php
// Встановлюємо часову зону, щоб уникнути розбіжностей
date_default_timezone_set('Europe/Kiev');

// Отримуємо "сирий" JSON-пакет (який є масивом подій)
$input = file_get_contents('php://input');
// Та перетворюємо JSON-рядок у РНР-масив
$batchData = json_decode($input, true);

// Перевіряємо, чи дані отримано І чи є вони масивом (оскільки це пакет)
if ($batchData && is_array($batchData)) {

    // Створюємо порожній рядок, де будемо накопичувати всі записи
    $logEntries = '';
    // Отримуємо серверний час ОДИН РАЗ (всі події в пакеті збережені одночасно)
    $server_time = date('Y-m-d H:i:s.u');
    // Додаємо час пакетного збереження на сервері до кожної події
    foreach ($batchData as $data) {
        
        $data['time_batch_server'] = $server_time;
        // Перейменовуємо поле 'time' у 'time_local', якщо воно існує
        if (isset($data['time'])) {
            $data['time_local'] = $data['time'];
            unset($data['time']);
        }
        // Форматуємо окрему подію в JSON і додаємо її до загального рядка $logEntries
        $logEntries .= json_encode($data) . PHP_EOL;
    }
    
    // Записуємо ВЕСЬ накопичений рядок $logEntries у файл (додаємо в кінець)
    file_put_contents('events_batch.log', $logEntries, FILE_APPEND | LOCK_EX);
    
    // Повідомляємо про успішне збереження
    http_response_code(200);
    echo json_encode(['status' => 'success', 'records' => count($batchData)]);
} else {
    // Повідомляємо про помилку, якщо дані не отримані або це не масив
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'No valid batch data received']);
}
?>