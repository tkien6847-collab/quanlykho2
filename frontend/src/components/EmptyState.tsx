/**
 * Thông báo dùng chung khi danh sách chưa có dữ liệu hoặc người dùng chưa chọn mục để xem.
 * Nội dung cụ thể được truyền qua prop message.
 */
export default function EmptyState({ message }: { message: string }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">▤</span>
      <strong>Chưa có dữ liệu</strong>
      <p>{message}</p>
    </div>
  );
}
