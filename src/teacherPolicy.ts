export interface TeacherIdentity {
  email: string | null;
  emailVerified: boolean;
  providers: string[];
}

const teacherEmails = new Set([
  "andrewpcarlson85@gmail.com",
  "jiverson@minnetonkachristian.com",
]);

export function isApprovedTeacher(user: TeacherIdentity | null): boolean {
  return (
    !!user &&
    user.emailVerified &&
    user.providers.includes("google.com") &&
    teacherEmails.has((user.email ?? "").trim().toLowerCase())
  );
}
