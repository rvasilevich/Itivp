// Скелетон-лоадеры: вместо текстовых плашек «Загрузка…» — серые
// мерцающие блоки, повторяющие структуру будущего контента.
export function SkeletonBlock({ width = '100%', height = 12, style }) {
  return <div className="skeleton" style={{ width, height, ...style }} />;
}

// Скелетон строки таблицы
export function SkeletonRow({ columns = 6 }) {
  return (
    <tr>
      {Array.from({ length: columns }, (_, index) => (
        <td key={index}>
          <SkeletonBlock width={index === 0 ? '70%' : '50%'} height={12} />
        </td>
      ))}
    </tr>
  );
}

// Скелетон таблицы целиком
export function SkeletonTable({ rows = 6, columns = 6 }) {
  return (
    <table className="data-table">
      <thead>
        <tr>
          {Array.from({ length: columns }, (_, index) => (
            <th key={index}>
              <SkeletonBlock width="60%" height={10} />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: rows }, (_, index) => (
          <SkeletonRow key={index} columns={columns} />
        ))}
      </tbody>
    </table>
  );
}

// Скелетон KPI-карточки
export function SkeletonStatCard() {
  return (
    <div className="panel" style={{ padding: 16 }}>
      <SkeletonBlock width="55%" height={10} />
      <SkeletonBlock width="35%" height={26} style={{ marginTop: 10 }} />
    </div>
  );
}
