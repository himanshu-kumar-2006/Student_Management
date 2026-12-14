import { useEffect, useState } from "react";
import logo from "../Assets/logo.jpg";

const emptyForm = {
  name: "",
  studentId: "",
  email: "",
  course: "",
};

async function getError(response) {
  const body = await response.json().catch(() => ({}));
  return body.error || "Something went wrong. Please try again.";
}

export default function App() {
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadStudents() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/students");
      if (!response.ok) {
        throw new Error(await getError(response));
      }
      setStudents(await response.json());
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function addStudent(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!response.ok) {
        throw new Error(await getError(response));
      }
      const student = await response.json();
      setStudents((current) => [...current, student]);
      setForm(emptyForm);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeStudent(studentId) {
    setError("");
    try {
      const response = await fetch(
        `/api/students/${encodeURIComponent(studentId)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        throw new Error(await getError(response));
      }
      setStudents((current) =>
        current.filter((student) => student.studentId !== studentId),
      );
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  return (
    <main className="page-shell">
      <header className="page-header">
        <img className="brand-logo" src={logo} alt="CIMAGE logo" />
        <div>
          <p className="eyebrow">STUDENT DIRECTORY</p>
          <h1>CIMAGE STUDENT RECORDS</h1>
        </div>
      </header>

      <section className="intro">
        <div>
          <p className="eyebrow">CIMAGE ADMINISTRATION</p>
          <h2>Keep every student in record.</h2>
          <p className="intro-copy">
            Add student details and keep your directory up to date.
          </p>
        </div>
        <div className="record-count" aria-live="polite">
          <span>{students.length}</span>
          <span>students</span>
        </div>
      </section>

      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}

      <div className="content-grid">
        <section className="panel form-panel" aria-labelledby="add-heading">
          <div className="panel-heading">
            <div className="step-number">01</div>
            <div>
              <p className="eyebrow">NEW ENTRY</p>
              <h2 id="add-heading">Add a student</h2>
            </div>
          </div>
          <form onSubmit={addStudent}>
            <label>
              Full name
              <input
                autoComplete="name"
                name="name"
                onChange={updateField}
                placeholder="e.g. Himanshu Kumar"
                required
                value={form.name}
              />
            </label>
            <label>
              Student ID
              <input
                name="studentId"
                onChange={updateField}
                placeholder="e.g. 445-15885"
                required
                value={form.studentId}
              />
            </label>
            <label>
              Email address
              <input
                autoComplete="email"
                name="email"
                onChange={updateField}
                placeholder="himanshu.15885@cimage.in"
                required
                type="email"
                value={form.email}
              />
            </label>
            <label>
              Course
              <input
                name="course"
                onChange={updateField}
                placeholder="e.g. BCA"
                required
                value={form.course}
              />
            </label>
            <button className="primary-button" disabled={saving} type="submit">
              {saving ? "Saving..." : "Add student"}
              <span aria-hidden="true">→</span>
            </button>
          </form>
        </section>

        <section
          className="panel roster-panel"
          aria-labelledby="roster-heading"
        >
          <div className="roster-heading">
            <div>
              <p className="eyebrow">DIRECTORY</p>
              <h2 id="roster-heading">Enrolled students</h2>
            </div>
            <span className="count-badge">{students.length}</span>
          </div>

          {loading ? (
            <p className="empty-state">Loading student records...</p>
          ) : students.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true">
                ＋
              </div>
              <h3>No students yet</h3>
              <p>Your new student records will appear here.</p>
            </div>
          ) : (
            <ul className="student-list">
              {students.map((student) => (
                <li className="student-card" key={student.studentId}>
                  <div className="avatar" aria-hidden="true">
                    {student.name.trim().charAt(0).toUpperCase()}
                  </div>
                  <div className="student-details">
                    <h3>{student.name}</h3>
                    <p>{student.course}</p>
                    <div className="student-meta">
                      <span>{student.studentId}</span>
                      <a href={`mailto:${student.email}`}>{student.email}</a>
                    </div>
                  </div>
                  <button
                    aria-label={`Remove ${student.name}`}
                    className="remove-button"
                    onClick={() => removeStudent(student.studentId)}
                    type="button"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <footer>Student records are saved on this server.</footer>
    </main>
  );
}
