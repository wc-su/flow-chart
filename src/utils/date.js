export function formatDateTime(timestamp) {
  const newDate = new Date(timestamp);
  const year = newDate.getFullYear();
  const month = (newDate.getMonth() + 1).toString().padStart(2, '0');
  const date = newDate.getDate().toString().padStart(2, '0');
  const hours = newDate.getHours().toString().padStart(2, '0');
  const minutes = newDate.getMinutes().toString().padStart(2, '0');
  const seconds = newDate.getSeconds().toString().padStart(2, '0');
  return `${year}/${month}/${date} ${hours}:${minutes}:${seconds}`;
}
