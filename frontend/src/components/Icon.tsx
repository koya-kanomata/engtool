const paths: Record<string, string> = {
  network: "M9 3h6v5H9z M12 8v5 M5 16v-3h14v3 M2 16h6v5H2z M16 16h6v5h-6z",
  converter: "M3 7h17l-4-4 M21 17H4l4 4",
  security: "M12 2l8 3v6q0 7-8 11-8-4-8-11V5z M8 11l3 3 5-5",
  linux: "M2 4h20v16H2z M6 9l3 3-3 3 M12 15h5",
  development: "M7 6l-6 6 6 6 M17 6l6 6-6 6 M14 3l-4 18",
  all: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  search: "M17 17l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
  arrow: "M9 6l6 6-6 6",
};
export function Icon({ name }: { name: string }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={paths[name] ?? paths.all} />
    </svg>
  );
}
