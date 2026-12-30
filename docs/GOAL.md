# Демо GREEN API

Два основных состояния:
* Вход
* Лента сообщений

Будет в одной странице. Должен быть реализован такой сценарий:

1. Вход: форма, куда пользователь вводит: apiUrl, idInstance, apiTokenInstance, номер телефона получателя.
2. Пользователь вводит, подтверждает ввод
3. Если неуспешно - сообщение в форме входа.
4. Если успешно, скрываем форму входа, показываем ленту сообщений (чат) с полем для ввода нового сообщения.
5. Пользователь вводит новое сообщение (текстовое), отправляет получателю.
6. И может увидеть ответ получателя в ленте.

## Форма входа

Поля:
* apiUrl: по умолчанию "https://api.green-api.com", валидация: валидный урл
* idInstance: по умолчанию пусто, плейсходер "idInstance", валидация: не пусто, максимально 32 символа
* apiTokenInstance: по умолчанию пусто, плейсхолдер "apiTokenInstance", валидация: не пусто, макимально 64 символа. Как поле для пароля, со звездочками
* phoneNumber: по умолчанию пусто, плейсходер "phoneNumber", валидация: Номер телефона в международном формате

Кнопка "Перейти в чат".
Щелчок: если форма не валидна - сообщения под невалидными полями. Если валидна,
посылаем запросы последовательно:
* {{apiUrl}}/waInstance{{idInstance}}/getStateInstance/{{apiTokenInstance}} (см. https://green-api.com/telegram/docs/api/account/GetStateInstance/) - состояние инстанса.
* {{apiUrl}}/waInstance{{idInstance}}/checkAccount/{{apiTokenInstance}} (см. https://green-api.com/telegram/docs/api/service/CheckAccount/) - чтобы получить идентификатор чата. Вызывается только когда состояние инстанса - authorized: если с инстансом что-то не так, подключаться к чату нет смысла.

Запросы идут через fetch API (rxjs fromFetch): тело ответа читается асинхронно, результат проверяется по response.ok, потому что fetch не бросает исключение на HTTP-ошибки.

Пока ждем ответа, кнопка становится disabled, лейбл меняется на "Переходим..."

Если получаем исключение, инстанс не в состоянии authorized или аккаунт в мессенджере не найден - сообщение в форме входа.

Если успешно - форма скрывается, показываем чат.

## Лента сообщений MessageFeed

Две части:
* Список сообщений чата из отдельных блоков. После монтирования компонента запускаем опрос на получение уведомлений об изменениях в чате {{apiUrl}}/waInstance{{idInstance}}/receiveNotification/{{apiTokenInstance}}?receiveTimeout={{seconds}}, см. https://green-api.com/telegram/docs/api/receiving/technology-http-api/ReceiveNotification/ Используем receiveTimeout 30 сек. После получения ответа с уведомлением, вызываем удаление этого уведомления DELETE {{apiUrl}}/waInstance{{idInstance}}/deleteNotification/{{apiTokenInstance}}/{{receiptId}}
 см. https://green-api.com/telegram/docs/api/receiving/technology-http-api/DeleteNotification/ . Потом вызываем снова {{apiUrl}}/waInstance{{idInstance}}/receiveNotification/{{apiTokenInstance}}?receiveTimeout={{seconds}} и так далее.
* Форма добавления сообщения: TextArea, максимально 4096 символов, обязательное. Кнопка сабмита "Отправить", disabled, если в процессе отправки или поле пусто. По сабмиту - запрос отправка сообщения {{apiUrl}}/waInstance{{idInstance}}/sendMessage/{{apiTokenInstance}} см. https://green-api.com/telegram/docs/api/sending/SendMessage/

