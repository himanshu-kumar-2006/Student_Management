const express = require("express");
const fs = require("node:fs/promises");
const path = require("node:path");

const app = express();
const dataFile = path.join(__dirname, "data", "students.json");
const clientBuild = path.join(__dirname, "dist");

app.use(express.json({ limit: "16kb" }));

const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

async function readStudents() {
  try {
    const contents = await fs.readFile(dataFile, "utf8");
    const students = JSON.parse(contents);
    if (!Array.isArray(students)) {
      throw new Error("Student data must be a JSON array.");
    }
    return students;
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
    await fs.mkdir(path.dirname(dataFile), { recursive: true });
    await fs.writeFile(dataFile, "[]\n", "utf8");
    return [];
  }
}

async function writeStudents(students) {
  await fs.mkdir(path.dirname(dataFile), { recursive: true });
  await fs.writeFile(dataFile, `${JSON.stringify(students, null, 2)}\n`, "utf8");
}

function validateStudent(body) {
  const student = {
    name: typeof body.name === "string" ? body.name.trim() : "",
    studentId: typeof body.studentId === "string" ? body.studentId.trim() : "",
    email: typeof body.email === "string" ? body.email.trim() : "",
    course: typeof body.course === "string" ? body.course.trim() : ""
  };

  if (Object.values(student).some((value) => !value)) {
    return { error: "Name, student ID, email, and course are required." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.email)) {
    return { error: "Enter a valid email address." };
  }
  return { student };
}

app.get(
  "/api/students",
  asyncHandler(async (_req, res) => {
    res.json(await readStudents());
  })
);

app.post(
  "/api/students",
  asyncHandler(async (req, res) => {
    const result = validateStudent(req.body || {});
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }

    const students = await readStudents();
    const duplicate = students.some(
      (student) =>
        student.studentId.toLowerCase() === result.student.studentId.toLowerCase()
    );
    if (duplicate) {
      return res.status(409).json({ error: "That student ID is already in use." });
    }

    students.push(result.student);
    await writeStudents(students);
    res.status(201).json(result.student);
  })
);

app.delete(
  "/api/students/:studentId",
  asyncHandler(async (req, res) => {
    const students = await readStudents();
    const remaining = students.filter(
      (student) => student.studentId !== req.params.studentId
    );
    if (remaining.length === students.length) {
      return res.status(404).json({ error: "Student not found." });
    }

    await writeStudents(remaining);
    res.status(204).end();
  })
);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});

app.use(express.static(clientBuild));
app.get("*", (_req, res, next) => {
  res.sendFile(path.join(clientBuild, "index.html"), (error) => {
    if (error) {
      next(error);
    }
  });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "An unexpected server error occurred." });
});

module.exports = app;