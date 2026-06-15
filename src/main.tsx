import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { RouterProvider } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { store } from './store'
import { router } from './router'
import { applyDarkClass } from './shared/utils'
import './index.css'

// Restore saved theme on boot
const saved = localStorage.getItem('theme') as 'light' | 'dark' | null
applyDarkClass(saved ?? 'light')

async function main() {
  const { worker } = await import('./mocks/browser')
  await worker.start({ onUnhandledRequest: 'bypass' })
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Provider store={store}>
        <RouterProvider router={router} />
        <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      </Provider>
    </StrictMode>
  )
}
main()
