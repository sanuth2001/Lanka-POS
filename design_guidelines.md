# Design Guidelines: Sri Lanka Shops & Agents POS System

## Design Approach
**System-Based Approach**: Drawing from Material Design and Fluent Design principles for data-heavy business applications. This POS system prioritizes functional clarity, rapid task completion, and information hierarchy over visual flair.

**Key Principles**:
- Efficiency-first: Minimize clicks and cognitive load for repeated daily tasks
- Scannable data: Clear visual hierarchy for quick information processing
- Task-oriented layouts: Group related actions and data logically

## Typography

**Font Stack**: System fonts for optimal performance and native feel
```
Primary: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif
Monospace (for numbers/codes): "SF Mono", Monaco, monospace
```

**Type Scale**:
- Page Headers: 24px / 600 weight
- Section Headers: 18px / 600 weight
- Body Text: 14px / 400 weight
- Labels: 12px / 500 weight / uppercase tracking
- Invoice Numbers/Data: 14px / 500 weight / monospace
- Totals/Amounts: 20px / 700 weight / monospace

## Layout System

**Spacing Units**: Consistent 8px base grid
- Use Tailwind-equivalent: `2, 3, 4, 6, 8, 12, 16` units
- Form fields: `mb-4` between inputs
- Section spacing: `p-6` for cards, `mb-8` between sections
- Table cells: `p-3`

**Container Strategy**:
- Main wrapper: `max-width: 1200px` centered
- Mobile: Full width with `p-4` padding
- Cards: `p-6` internal padding, `mb-6` spacing

**Grid Patterns**:
- Desktop: 2-column layout (60% POS panel / 40% invoice preview)
- Tablet: Single column, stacked sections
- Mobile: Single column, full-width cards

## Component Library

### Navigation Header
- Sticky top bar with app title "POS System"
- Right-aligned: Current date, optional user indicator
- Height: 64px
- Bottom border separator

### Form Controls
**Dropdowns**:
- Height: 44px for easy mobile tapping
- Full-width on mobile, constrained on desktop
- Clear labels above (not placeholder-only)
- Border: 1px solid, rounded corners (4px)

**Input Fields**:
- Height: 44px
- Qty inputs: Max-width 120px, number type with spinner controls
- Right-aligned text for numerical inputs

**Buttons**:
- Primary (Save/Add): 44px height, medium weight text, 6px border-radius
- Secondary (Clear/Cancel): Same size, outlined style
- Icon + Text buttons for "Add to Invoice"
- Full-width on mobile, auto-width on desktop

### Invoice Builder Card
- Prominent card with subtle elevation (shadow)
- Sections clearly separated: Shop/Agent Selection → Product Selection → Line Items → Total
- Visual progression from top to bottom

### Line Items Table
**Structure**:
- Sticky header row
- Columns: Product Name (40%) | Qty (15%) | Unit Price (20%) | Line Total (20%) | Remove (5%)
- Striped rows for scannability
- Right-align all numerical columns
- Remove button: Small, icon-only (×)

**Mobile adaptation**:
- Stack to cards showing: Product name (bold), Qty × Price = Total, Remove button

### Total Display
- Prominent placement below line items
- Large, bold monospace font
- Prefix with "Total Amount (LKR):"
- Visual weight: Heavier border-top separator

### Sales History Section
**List/Table View**:
- Compact table: Invoice No. | Date | Shop | Agent | Amount
- Latest 50 items with scroll
- Invoice numbers in monospace
- Amounts right-aligned
- Subtle hover state for rows

### Master Data Section (if displayed)
- Tabbed interface: Shops | Agents | Products
- Simple data tables with add/edit capabilities
- Compact card-based layout on mobile

## Interaction Patterns

**State Feedback**:
- Success messages: Toast notification top-right (auto-dismiss 3s)
- Form validation: Inline error messages below fields
- Loading states: Subtle spinner on buttons during API calls
- Disabled states: 50% opacity, no cursor pointer

**Mobile Considerations**:
- Large tap targets (minimum 44px)
- Sticky "Save Invoice" button at bottom on mobile
- Collapsible sections with accordion behavior
- Drawer-style panels for secondary actions

## Data Visualization

**Currency Display**:
- Always prefix with "LKR" or "Rs."
- Comma-separated thousands: `1,250.00`
- Two decimal places for all amounts
- Monospace font for alignment

**Invoice Numbers**:
- Monospace font
- Subtle badge/chip treatment
- Copyable on click (optional enhancement)

## Responsive Breakpoints

- Mobile: < 640px (single column, stacked)
- Tablet: 640px - 1024px (adjusted spacing)
- Desktop: > 1024px (multi-column layouts)

## Accessibility

- Clear focus indicators on all interactive elements
- Label-input associations
- Keyboard navigation support
- ARIA labels for icon-only buttons
- High contrast text ratios

## Images
**No images required** - This is a data-focused business application where imagery would distract from efficient task completion. Any branding elements should be simple text/logo treatment in the header.