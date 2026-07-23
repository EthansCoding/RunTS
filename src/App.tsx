import { AppShell } from './components/AppShell.tsx'
import { useRunTSStore } from './lib/store.ts'

function App() {
  const theme = useRunTSStore((s) => s.theme)
  return <AppShell theme={theme} />
}

export default App
