import { SignInButton, SignUpButton, UserButton, Show } from '@clerk/react';
import { Button } from '@heroui/react';


function App() {

  return (
    <div>
      <h1 className="text-3xl font-bold">Welcome to the IMESSAGE</h1>

      <header>
        <Show when="signed-out">
          <SignInButton mode="modal"/>
          <SignUpButton mode="modal"/>
        </Show>
        <Show when="signed-in">
          <UserButton />
        </Show>
      </header>

      <Button>Click me</Button>
    </div>
  )
}

export default App
