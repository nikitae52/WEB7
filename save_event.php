<?php
// Встановлюємо часову зону, щоб уникнути розбіжностей
date_default_timezone_set('Europe/Kiev');

// Отримуємо JSON дані
$input = file_get_contents('php://input');
//Та перетворюємо їх у РНР-масив
$data = json_decode($input, true);

if ($data) {
    // Додаємо серверний час з точністю до мікросекунд
    $data['time_server'] = date('Y-m-d H:i:s.u');
    
    // Форматуємо масив data у JSON рядок і додаємо в кінець файлу символ нового рядка
    $logEntry = json_encode($data) . PHP_EOL;
    
    // Записуємо в файл (FILE_APPEND додає в кінець файлу)
    file_put_contents('events_immediate.log', $logEntry, FILE_APPEND | LOCK_EX);
    
    //повідомляємо про успішне збереження
    http_response_code(200);
    echo json_encode(['status' => 'success']);
} else {
    //повідомляємо про помилку, якщо дані не отримані
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'No data received']);
}
?>