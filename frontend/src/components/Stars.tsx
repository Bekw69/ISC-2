export default function Stars({ rating, count }: { rating: number; count?: number }) {
  const filled = Math.round(Number(rating) || 0)
  return (
    <span className="inline-flex items-center gap-1">
      <span className="text-yellow-400 leading-none">
        {'★'.repeat(filled)}{'☆'.repeat(5 - filled)}
      </span>
      {count !== undefined && (
        <span className="text-xs text-gray-400">({count})</span>
      )}
    </span>
  )
}
