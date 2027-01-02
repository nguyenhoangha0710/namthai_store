import { Button } from '../shared/ui/button.tsx';
import { Message } from '../shared/ui/message.tsx';

/** Shown when a page breaks. Reloading starts it from a clean state. */
export function CrashPage() {
  return (
    <Message page title="Trang này vừa gặp lỗi" text="Tải lại trang để tiếp tục.">
      <Button onClick={() => window.location.reload()}>Tải lại trang</Button>
    </Message>
  );
}
