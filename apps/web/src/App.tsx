import { Route, Routes } from 'react-router-dom'
import './App.css'
import CheckoutPage from './pages/CheckoutPage'
import QRPage from './pages/QRPage'

function App() {
  return (
    <Routes>
      <Route path='/' element={<CheckoutPage />} />
      <Route path='/qr/:id' element={<QRPage />} />
    </Routes>
  )
}

export default App