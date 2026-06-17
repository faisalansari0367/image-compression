import { Component } from 'react';

interface Props { children: React.ReactNode; }
interface State { hasError: boolean; }

export default class ImageErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError() { return { hasError: true }; }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          width: '100%', height: '100%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(30,30,30,0.8)', color: '#6e6e6e',
          fontSize: 11, fontWeight: 600, borderRadius: 'var(--radius)',
        }}>
          Failed to load image
        </div>
      );
    }
    return this.props.children;
  }
}
