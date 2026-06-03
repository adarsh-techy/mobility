export default function DashboardFilters() {
  return (
    <div className="flex flex-wrap gap-3">
      {[
        { label: 'All Dates',   options: ['Today', 'This Week', 'This Month'] },
        { label: 'All Types',   options: ['SUV', 'Sedan', 'Pickup', 'MPV'] },
        { label: 'All Branches',options: ['KL', 'Penang', 'JB', 'Sabah'] },
        { label: 'All Status',  options: ['Active', 'Pending', 'Completed', 'Cancelled'] },
      ].map(f => (
        <select
          key={f.label}
          defaultValue=""
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-600 focus:outline-none focus:border-primary-500 bg-white"
        >
          <option value="">{f.label}</option>
          {f.options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      ))}
    </div>
  )
}
