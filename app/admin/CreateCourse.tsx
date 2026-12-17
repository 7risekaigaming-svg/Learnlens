export function CreateCourse({ data, busy, act }: any) {
  const teachers = data.users.filter((u: any) => u.role === 'teacher');
  return (
    <section className="panel detail-panel">
      <h2>Create a course</h2>
      {teachers.length ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            if (await act('course', Object.fromEntries(new FormData(form)), 'Course created'))
              form.reset();
          }}
        >
          <div className="form-grid">
            <label>
              Course name
              <input name="name" maxLength={100} required />
            </label>
            <label>
              Code
              <input name="code" maxLength={30} required />
            </label>
            <label>
              Teacher
              <select name="teacher">
                {teachers.map((u: any) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Description
              <input name="description" maxLength={300} required />
            </label>
          </div>
          <button className="primary" disabled={busy}>
            Create course
          </button>
        </form>
      ) : (
        <p>Add a teacher below before creating a course.</p>
      )}
    </section>
  );
}
