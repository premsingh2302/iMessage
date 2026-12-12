import toast from 'react-hot-toast';

function ChatPage() {
  return (
    <div>ChatPage
      <button onClick={() => toast.error("This is an error toast!")}>Show Error Toast</button>
    </div>
  )
}

export default ChatPage;