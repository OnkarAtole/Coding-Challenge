export default function RatingSelector({ value, onChange }) {
  return (
    <div className="rating-selector">
      {[1, 2, 3, 4, 5].map((num) => (
        <button
          key={num}
          type="button"
          className={`star-btn ${Number(value) === num ? 'selected' : ''}`}
          onClick={() => onChange(num)}
        >
          {num} ★
        </button>
      ))}
    </div>
  );
}
