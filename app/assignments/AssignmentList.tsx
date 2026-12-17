import { Plus, Search } from 'lucide-react';
import { Empty, Heading } from '../shared/ui';
export function AssignmentList({
  teacher,
  data,
  visible,
  row,
  newAssignment,
  search,
  setSearch,
  course,
  setCourse,
}: any) {
  return (
    <>
      <Heading
        title={teacher ? 'Make the next step clear.' : 'One assignment at a time.'}
        sub={
          teacher
            ? 'Publish meaningful work and give students a clear path forward.'
            : 'Everything you need to plan, prepare, and submit.'
        }
        action={
          teacher ? (
            <button className="primary" onClick={newAssignment}>
              <Plus size={17} />
              Create assignment
            </button>
          ) : undefined
        }
      />
      <div className="filters">
        <label className="search">
          <Search size={18} />
          <input
            aria-label="Search assignments"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find an assignment…"
          />
        </label>
        <select aria-label="Filter by course" value={course} onChange={(e) => setCourse(e.target.value)}>
          <option value="all">All courses</option>
          {data.courses.map((c: any) => (
            <option value={c.id} key={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <section className="panel">
        {visible.length ? (
          visible.map(row)
        ) : (
          <Empty title="No assignments found">Try another course or search.</Empty>
        )}
      </section>
    </>
  );
}
