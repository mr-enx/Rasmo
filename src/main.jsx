import React from 'react'
import { createRoot } from 'react-dom/client'
import 'tldraw/tldraw.css'
import 'vazirmatn/Vazirmatn-Variable-font-face.css'
import './utils/theme.css'
import './fonts.css'
import './app.css'
import App from './App'

createRoot(document.getElementById('root')).render(<App />)
