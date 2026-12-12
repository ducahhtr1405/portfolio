/*
 * ============================================================
 *  PORTFOLIO DATA — chỉnh sửa nội dung tại đây.
 *  Tất cả chữ hiện đang là placeholder.
 * ============================================================
 */
window.PORTFOLIO = {
  name: "TRAN DUC ANH",          // chữ dọc lớn mép trái + header các trang

  // Hộp trắng góc trên trái (giống ô "current wallet" trong game)
  wallet: { value: "PORTFOLIO", label: "ver. 0.1" },

  // Các mục menu chính (thứ tự = thứ tự hiển thị)
  menu: [
    { id: "about",    label: "ABOUT ME", desc: "About Me",      guide: "Who am I?" },
    { id: "skills",   label: "SKILLS",   desc: "View Skills",   guide: "Which skill do you want to inspect?" },
    { id: "projects", label: "PROJECTS", desc: "View Projects", guide: "Which project do you want to see?" },
    { id: "contact",  label: "CONTACT",  desc: "Get in Touch",  guide: "How do you want to reach me?" },
  ],

  about: {
    tag: "PROFILE",
    rows: [
      { label: "Name",       value: "—", stat: "" },
      { label: "Role",       value: "—", stat: "" },
      { label: "Location",   value: "—", stat: "" },
      { label: "Experience", value: "—", stat: "" },
      { label: "Education",  value: "—", stat: "" },
      { label: "GitHub",     value: "ducahhtr1405", href: "https://github.com/ducahhtr1405", stat: "" },
      { label: "Portfolio",   value: "GitHub Repository", href: "https://github.com/ducahhtr1405/portfolio", stat: "" },
    ],
    info: { effect: "Bio", text: "Placeholder — write a short introduction about yourself here." },
  },

  skills: [
    { name: "Skill 01", group: "CORE", level: 0, exp: 0, years: 0, color: "#2bd1ff", detail: ["Detail A", "Detail B"] },
    { name: "Skill 02", group: "",     level: 0, exp: 0, years: 0, color: "#e23cc4", detail: ["Detail A", "Detail B"] },
    { name: "Skill 03", group: "",     level: 0, exp: 0, years: 0, color: "#2f62ff", detail: ["Detail A", "Detail B"] },
    { name: "Skill 04", group: "CORE", level: 0, exp: 0, years: 0, color: "#9aa3ad", detail: ["Detail A", "Detail B"] },
    { name: "Skill 05", group: "CORE", level: 0, exp: 0, years: 0, color: "#e32a3c", detail: ["Detail A", "Detail B"] },
    { name: "Skill 06", group: "",     level: 0, exp: 0, years: 0, color: "#f4d23a", detail: ["Detail A", "Detail B"] },
    { name: "Skill 07", group: "",     level: 0, exp: 0, years: 0, color: "#ff8a2b", detail: ["Detail A", "Detail B"] },
    { name: "Skill 08", group: "",     level: 0, exp: 0, years: 0, color: "#8a8f5a", detail: ["Detail A", "Detail B"] },
  ],

  projects: [
    { title: "Project 01", year: "----", tags: ["Tag", "Tag"], desc: "Placeholder project description.", link: "" },
    { title: "Project 02", year: "----", tags: ["Tag", "Tag"], desc: "Placeholder project description.", link: "" },
    { title: "Project 03", year: "----", tags: ["Tag", "Tag"], desc: "Placeholder project description.", link: "" },
    { title: "Project 04", year: "----", tags: ["Tag", "Tag"], desc: "Placeholder project description.", link: "" },
    { title: "Project 05", year: "----", tags: ["Tag", "Tag"], desc: "Placeholder project description.", link: "" },
  ],

  contact: {
    tag: "CONTACT",
    rows: [
      { label: "Email",    value: "—", href: "" },
      { label: "GitHub",   value: "—", href: "" },
      { label: "LinkedIn", value: "—", href: "" },
      { label: "Facebook", value: "—", href: "" },
    ],
    info: { effect: "Note", text: "Placeholder — preferred way to contact, availability, etc." },
  },
};
