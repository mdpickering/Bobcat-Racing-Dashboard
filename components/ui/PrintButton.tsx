'use client'

import { Printer } from 'lucide-react'
import Button from './Button'

// Opens the browser's print dialog. Choosing "Save as PDF" there gives a clean one-page file of the page: the app's menus are hidden
// and the colours are switched to the light theme while printing (see the @media print rules in globals.css).
export default function PrintButton({ label = 'Print or save as PDF' }: { label?: string }) {
  return (
    <Button type="button" size="sm" variant="secondary" onClick={() => window.print()} className="print:hidden">
      <Printer size={12} aria-hidden="true" /> {label}
    </Button>
  )
}
