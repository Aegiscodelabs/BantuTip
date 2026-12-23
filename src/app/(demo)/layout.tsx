import { DemoSession } from '@/features/demo/session';
import '../demo.css';
import './sprint2.css';

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return <DemoSession>{children}</DemoSession>;
}
