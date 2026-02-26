import { format, isToday, isThisYear } from "date-fns";

export function formatMessageTime(timestamp: number): string {
  const date = new Date(timestamp);
  if (isToday(date)) return format(date, "h:mm a");
  if (isThisYear(date)) return format(date, "MMM d, h:mm a");
  return format(date, "MMM d yyyy, h:mm a");
}
export function formatLastSeen(lastSeen: number): string {
  const diff = Date.now() - lastSeen;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Last seen just now";
  if (minutes < 60) return `Last seen ${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  if (hours < 24) return `Last seen ${hours} hour${hours === 1 ? "" : "s"} ago`;
  if (days < 7) return `Last seen ${days} day${days === 1 ? "" : "s"} ago`;
  return `Last seen on ${format(new Date(lastSeen), "MMM d")}`;
}