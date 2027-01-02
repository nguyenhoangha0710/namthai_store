import { ButtonLink } from '../shared/ui/button.tsx';
import { Message } from '../shared/ui/message.tsx';
import { usePageTitle } from '../shared/ui/page-title.ts';

export function NotFoundPage() {
  usePageTitle('Không tìm thấy trang');
  return (
    <Message page title="Không tìm thấy trang này" text="Link có thể đã cũ hoặc bị gõ sai.">
      <ButtonLink to="/">Về Trang chủ</ButtonLink>
    </Message>
  );
}
