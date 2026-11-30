// React 시작점: index.html의 #root 자리에 배경과 App 화면을 그린다.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import VillageBackdrop from './ui/VillageBackdrop.jsx'
import { installSoundUnlock } from './ui/sound.js'
import './App.css'

installSoundUnlock() // 화면을 한 번 누르면 효과음이 켜지게

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* 모든 화면 뒤의 배경: 눈 내리는 한옥 마을 */}
    <VillageBackdrop />
    <App />
  </StrictMode>,
)
