import { Component, lazy, Suspense } from 'react';

// Three.js is large (~600 KB), so it is only downloaded when this card appears.
const Month3D = lazy(() => import('./Month3D.jsx'));

/** If the device can't draw 3D (no WebGL), show a friendly message instead of crashing the page. */
class SceneBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function Month3DCard({ month, selected, onSelect }) {
  return (
    <section className="card card--3d" aria-labelledby="m3d-title">
      <div className="section-head">
        <div>
          <h2 id="m3d-title">Your month in 3D</h2>
          <p>Each tower is a day: taller means a higher average. Drag to spin, scroll to zoom, click a tower to open that day.</p>
        </div>
        <span className="badge-3d" aria-hidden="true">3D · WebGL</span>
      </div>
      <p className="sr-only">This 3D view shows the same data as the month calendar further down the page.</p>
      <div className="scene">
        <SceneBoundary fallback={<p className="scene__message">3D isn't available on this device. The calendar below shows the same data.</p>}>
          <Suspense fallback={<p className="scene__message">Building your month…</p>}>
            <Month3D month={month} selected={selected} onSelect={onSelect} />
          </Suspense>
        </SceneBoundary>
        <div className="scene__legend" aria-hidden="true">
          <span><i style={{ background: '#4ade80' }} /> All in range</span>
          <span><i style={{ background: '#fbbf24' }} /> Had a high</span>
          <span><i style={{ background: '#60a5fa' }} /> Had a low</span>
          <span><i style={{ background: 'rgb(74 222 128 / 35%)' }} /> Glass = 70–180 target</span>
        </div>
      </div>
    </section>
  );
}
