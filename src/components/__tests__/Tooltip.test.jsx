import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import Tooltip from '../Tooltip'

describe('Tooltip Component', () => {
  it('renders trigger element', () => {
    render(
      <Tooltip text="Help text">
        <button>Hover me</button>
      </Tooltip>
    )

    expect(screen.getByRole('button', { name: 'Hover me' })).toBeInTheDocument()
  })

  it('does not show tooltip by default', () => {
    render(
      <Tooltip text="Help text">
        <button>Hover me</button>
      </Tooltip>
    )

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('shows tooltip on mouse enter', async () => {
    render(
      <Tooltip text="Help text">
        <button>Hover me</button>
      </Tooltip>
    )

    const trigger = screen.getByRole('button', { name: 'Hover me' })
    fireEvent.mouseEnter(trigger)

    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toBeInTheDocument()
      expect(screen.getByText('Help text')).toBeInTheDocument()
    })
  })

  it('hides tooltip on mouse leave', async () => {
    render(
      <Tooltip text="Help text">
        <button>Hover me</button>
      </Tooltip>
    )

    const trigger = screen.getByRole('button', { name: 'Hover me' })
    fireEvent.mouseEnter(trigger)

    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toBeInTheDocument()
    })

    fireEvent.mouseLeave(trigger)

    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })
  })

  it('shows tooltip on focus', async () => {
    render(
      <Tooltip text="Help text">
        <button>Focus me</button>
      </Tooltip>
    )

    const trigger = screen.getByRole('button', { name: 'Focus me' })
    fireEvent.focus(trigger)

    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toBeInTheDocument()
      expect(screen.getByText('Help text')).toBeInTheDocument()
    })
  })

  it('hides tooltip on blur', async () => {
    render(
      <Tooltip text="Help text">
        <button>Focus me</button>
      </Tooltip>
    )

    const trigger = screen.getByRole('button', { name: 'Focus me' })
    fireEvent.focus(trigger)

    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toBeInTheDocument()
    })

    fireEvent.blur(trigger)

    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })
  })

  it('renders with custom position class', async () => {
    render(
      <Tooltip text="Help text" position="bottom">
        <button>Hover me</button>
      </Tooltip>
    )

    const trigger = screen.getByRole('button', { name: 'Hover me' })
    fireEvent.mouseEnter(trigger)

    await waitFor(() => {
      const tooltip = screen.getByRole('tooltip')
      expect(tooltip).toHaveClass('tooltip-bottom')
    })
  })

  it('renders tooltip with arrow in correct position', async () => {
    render(
      <Tooltip text="Help text" position="right">
        <button>Hover me</button>
      </Tooltip>
    )

    const trigger = screen.getByRole('button', { name: 'Hover me' })
    fireEvent.mouseEnter(trigger)

    await waitFor(() => {
      const tooltip = screen.getByRole('tooltip')
      const arrow = tooltip.querySelector('.tooltip-arrow-right')
      expect(arrow).toBeInTheDocument()
    })
  })

  it('supports left position', async () => {
    render(
      <Tooltip text="Help text" position="left">
        <span>Info</span>
      </Tooltip>
    )

    const trigger = screen.getByText('Info')
    fireEvent.mouseEnter(trigger)

    await waitFor(() => {
      const tooltip = screen.getByRole('tooltip')
      expect(tooltip).toHaveClass('tooltip-left')
      const arrow = tooltip.querySelector('.tooltip-arrow-left')
      expect(arrow).toBeInTheDocument()
    })
  })

  it('defaults to top position when no position provided', async () => {
    render(
      <Tooltip text="Help text">
        <span>Info</span>
      </Tooltip>
    )

    const trigger = screen.getByText('Info')
    fireEvent.mouseEnter(trigger)

    await waitFor(() => {
      const tooltip = screen.getByRole('tooltip')
      expect(tooltip).toHaveClass('tooltip-top')
    })
  })

  it('sets aria-describedby when tooltip is visible', async () => {
    render(
      <Tooltip text="Help text">
        <span>Info</span>
      </Tooltip>
    )

    const trigger = screen.getByText('Info')
    expect(trigger).not.toHaveAttribute('aria-describedby')

    fireEvent.mouseEnter(trigger)

    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-describedby', 'tooltip')
    })
  })

  it('removes aria-describedby when tooltip is hidden', async () => {
    render(
      <Tooltip text="Help text">
        <span>Info</span>
      </Tooltip>
    )

    const trigger = screen.getByText('Info')
    fireEvent.mouseEnter(trigger)

    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-describedby', 'tooltip')
    })

    fireEvent.mouseLeave(trigger)

    await waitFor(() => {
      expect(trigger).not.toHaveAttribute('aria-describedby')
    })
  })

  it('positions tooltip using fixed positioning', async () => {
    render(
      <Tooltip text="Help text">
        <button>Hover me</button>
      </Tooltip>
    )

    const trigger = screen.getByRole('button', { name: 'Hover me' })
    fireEvent.mouseEnter(trigger)

    await waitFor(() => {
      const tooltip = screen.getByRole('tooltip')
      expect(tooltip).toHaveStyle({ position: 'fixed' })
      expect(tooltip).toHaveStyle({ zIndex: '9999' })
    })
  })

  it('renders with multiple children', async () => {
    render(
      <Tooltip text="Help text">
        <span className="help-icon">?</span>
      </Tooltip>
    )

    const trigger = screen.getByText('?')
    fireEvent.mouseEnter(trigger)

    await waitFor(() => {
      expect(screen.getByText('Help text')).toBeInTheDocument()
    })
  })

  it('handles long tooltip text', async () => {
    const longText = 'This is a very long tooltip text that should wrap properly within the tooltip container and not overflow the boundaries of the tooltip element.'

    render(
      <Tooltip text={longText}>
        <button>Hover me</button>
      </Tooltip>
    )

    const trigger = screen.getByRole('button', { name: 'Hover me' })
    fireEvent.mouseEnter(trigger)

    await waitFor(() => {
      expect(screen.getByText(longText)).toBeInTheDocument()
    })
  })

  it('can be triggered with keyboard navigation', async () => {
    render(
      <Tooltip text="Help text">
        <button>Focus me</button>
      </Tooltip>
    )

    const trigger = screen.getByRole('button', { name: 'Focus me' })

    // Simulate keyboard navigation (Tab key focusing)
    trigger.focus()
    fireEvent.focus(trigger)

    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toBeInTheDocument()
    })
  })

  it('has keyboard accessibility attributes', () => {
    render(
      <Tooltip text="Help text">
        <span>Info</span>
      </Tooltip>
    )

    const trigger = screen.getByText('Info')
    // The trigger span should have tabIndex for keyboard accessibility
    expect(trigger).toHaveAttribute('tabindex', '0')
  })
})
