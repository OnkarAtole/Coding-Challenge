export default function SortHeader({ label, field, sortBy, sortOrder, onSort }) {
  const isActive = sortBy === field;
  const indicator = isActive ? (sortOrder === 'ASC' ? '▲' : '▼') : '⇅';

  return (
    <th>
      <button type="button" className="sort-btn" onClick={() => onSort(field)}>
        <span>{label}</span>
        <span className="sort-indicator">{indicator}</span>
      </button>
    </th>
  );
}
