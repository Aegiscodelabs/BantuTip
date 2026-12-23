import { MissingDemo } from '@/features/demo/PublicPages';
import { DemoSession } from '@/features/demo/session';
import './demo.css';

export default function NotFound() {
  return <DemoSession><MissingDemo /></DemoSession>;
}
