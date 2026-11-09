import { ChatTestComponent } from '../../components/chat/ChatTestComponent'

export default function ChatTestPage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">WebSocket Test</h1>
      <ChatTestComponent />
    </div>
  );
}