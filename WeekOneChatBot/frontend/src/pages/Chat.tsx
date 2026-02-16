import Sidebar from "../components/Sidebar";
import MessageList from "../components/MessageList";
import InputBox from "../components/InputBox";

export default function Chat() {
  return (
    <div className="h-screen flex bg-gradient-to-br from-slate-50 to-slate-100">
      <Sidebar />
      <main className="flex-1 flex flex-col">
        <MessageList />
        <InputBox />
      </main>
    </div>
  );
}
