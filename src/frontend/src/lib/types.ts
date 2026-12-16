export interface Session { access_token: string; refresh_token: string; expires_at: number; token_type: string }
export interface Actor { user_id: string; full_name: string; role: 'STUDENT' | 'ADMIN'; status: 'ACTIVE' | 'BANNED'; is_verified: boolean; notifications_enabled?: boolean }
export interface Category { category_id: string; name: string; is_active: boolean; post_count: number }
export interface Campus { campus_id: string; university_id: string; name: string; address: string }
export interface PostImage { image_id: string; position: number; mime_type: string; url: string; expires_at: string }
export interface ListedPost extends Post { cover_image: Pick<PostImage, 'image_id' | 'url' | 'expires_at'> | null }
export interface Post {
  post_id: string; post_type: 'LOST' | 'FOUND'; title: string; description: string | null;
  location_detail: string | null; incident_at: string; campus_id: string; category_id: string;
  status: 'ACTIVE' | 'RESOLVED' | 'REPORTED' | 'CLOSED'; verification_question: string | null;
  reward_amount: string | number | null; created_at: string; images?: PostImage[];
}
export interface Claim {
  claim_id: string; post_id: string; claimant_id: string; security_answer: string | null;
  claim_message: string | null; status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';
  decision_reason: string | null; submitted_at: string; decided_at: string | null;
  claimant_name?: string; claimant_status?: string; claimant_verified?: boolean; has_evidence?: boolean;
}
export interface Contact { contact_kind: 'PHONE' | 'EMAIL'; contact_value: string }
export interface PostEditDetails extends Contact { private_identifier: string | null; storage_location: string | null }
export const incidentLabel = { LOST: 'Thời gian mất đồ', FOUND: 'Thời gian nhặt đồ' };
export interface SchoolRequest {
  request_id: string; university_name: string; email_domain: string; contact_name: string;
  contact_email: string; notes: string | null; status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejection_reason: string | null; created_at: string; campuses?: { name: string; address: string }[];
}
export interface StudentAccount extends Pick<Actor, 'user_id' | 'full_name' | 'status' | 'is_verified'> {
  university_email: string; student_id: string | null; login_locked_until: string | null;
}
export interface AdminOwner extends Actor { university_email: string }
export interface ModerationCase extends Post { reports: { report_id: string; reason: string; detail_message: string | null; status: string }[]; owner: AdminOwner }
export interface QueuePost extends Post { pending_reporters: number }
export const postStatus: Record<Post['status'], string> = { ACTIVE: 'Đang mở', RESOLVED: 'Đã giải quyết', REPORTED: 'Chờ kiểm duyệt', CLOSED: 'Đã đóng' };
export const claimStatus: Record<Claim['status'], string> = { PENDING: 'Đang chờ', ACCEPTED: 'Đã chấp nhận', REJECTED: 'Bị từ chối', CANCELLED: 'Đã hủy' };
export const reportReasons: Record<string, string> = { SPAM: 'Nội dung rác', FALSE_INFO: 'Thông tin sai sự thật', INAPPROPRIATE: 'Nội dung không phù hợp', OTHER: 'Lý do khác' };
export const dateTime = (value: string) => new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value));
