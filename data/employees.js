// Данные хранятся в памяти: при перезапуске сервера изменения сбрасываются.
const employees = [
  {
    id: 1,
    name: 'Анна Смирнова',
    position: 'Ведущий разработчик',
    department: 'Отдел разработки',
    rating: 9.2,
    reviewDate: '2026-10-15',
    email: 'a.smirnova@example.com',
    comment:
      'Стабильно закрывает ключевые задачи, наставничает новых сотрудников и предлагает улучшения архитектуры.',
  },
  {
    id: 2,
    name: 'Дмитрий Ковалёв',
    position: 'Менеджер проектов',
    department: 'Проектный офис',
    rating: 7.8,
    reviewDate: '2026-10-08',
    email: 'd.kovalev@example.com',
    comment:
      'Уверенно ведёт коммуникацию с заказчиками, требуется больше внимания к срокам внутренних задач.',
  },
  {
    id: 3,
    name: 'Елена Орлова',
    position: 'HR-аналитик',
    department: 'Отдел персонала',
    rating: 8.6,
    reviewDate: '2026-09-30',
    email: 'e.orlova@example.com',
    comment:
      'Подготовила аналитику по вовлечённости команд, инициативно улучшила процесс онбординга.',
  },
  {
    id: 4,
    name: 'Игорь Лебедев',
    position: 'QA-инженер',
    department: 'Отдел качества',
    rating: 6.4,
    reviewDate: '2026-09-22',
    email: 'i.lebedev@example.com',
    comment:
      'Качественно выполняет регрессионное тестирование, стоит развивать автоматизацию проверок.',
  },
  {
    id: 5,
    name: 'Мария Волкова',
    position: 'Системный аналитик',
    department: 'Отдел аналитики',
    rating: 8.1,
    reviewDate: '2026-09-12',
    email: 'm.volkova@example.com',
    comment:
      'Формирует понятные требования и помогает команде находить компромиссы по спорным сценариям.',
  },
];

let lastId = employees.reduce((max, employee) => Math.max(max, employee.id), 0);

function nextEmployeeId() {
  lastId += 1;
  return lastId;
}

module.exports = { employees, nextEmployeeId };
