import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'

function App() {
  return (
    <Router>
      <div className="app">
        <h1>Expense & Invoice Manager</h1>
        <Routes>
          <Route path="/" element={<div>Welcome to Expense & Invoice Manager</div>} />
        </Routes>
      </div>
    </Router>
  )
}

export default App
