# emoCAPTCHA Project Architecture Documentation

## Project Overview
emoCAPTCHA is a next-generation CAPTCHA system that verifies users through facial expressions instead of traditional text or image recognition. Users are prompted to mimic specific emoji expressions, making the verification process more engaging and human-centric.

## Core Features
- Real-time facial expression detection
- Emoji-based challenges
- Dual verification engines (MediaPipe and Gemini API)
- Immediate feedback with confidence scores
- Dark mode support
- Mobile-responsive design

## Project Structure

### Root Directory Files
- `next.config.ts` - Next.js configuration
- `tailwind.config.js` - Tailwind CSS customization
- `postcss.config.js` - PostCSS configuration for Tailwind
- `tsconfig.json` - TypeScript configuration
- `components.json` - Shadcn/UI components configuration

### Key Directories

#### `/app`
The Next.js 13+ app directory containing the application's routes and layouts.
- `layout.tsx` - Root layout with theme provider
- `page.tsx` - Main landing page
- `/api/score/route.ts` - API endpoint for Gemini-based verification

#### `/components`
React components used throughout the application.
- `EmoCaptcha.tsx` - **Main Component**
  - Handles camera initialization
  - Manages facial recognition
  - Controls verification flow
  - Provides user feedback
- `/ui/*` - Reusable UI components (buttons, dialogs)

#### `/constants`
Configuration and constant values.
- `emojis.ts` - Defines available emoji challenges and threshold values

#### `/lib`
Core business logic and utilities.
- `evaluate.ts` - Facial expression evaluation logic
- `utils.ts` - Common utility functions

#### `/public`
Static assets like SVG icons and images.

## Core Technologies
1. **Frontend Framework**: Next.js 13+
2. **Styling**: Tailwind CSS + Shadcn/UI
3. **ML/Computer Vision**: MediaPipe Face Landmarker
4. **AI Integration**: Google Gemini API
5. **Type Safety**: TypeScript

## Key Components Analysis

### 1. EmoCaptcha Component
**Location**: `/components/EmoCaptcha.tsx`
**Purpose**: Main component orchestrating the CAPTCHA experience

**Key Features**:
- Camera handling
- Challenge management
- Real-time facial analysis
- Result visualization

**State Management**:
```typescript
- videoRef: Camera stream
- landmarkerImageRef: MediaPipe model instance
- activeChallenge: Current emoji challenge
- verified: Verification status
- analyzing: Processing status
- lastConfidence: Latest verification score
```

### 2. Facial Expression Evaluation
**Location**: `/lib/evaluate.ts`
**Purpose**: Core logic for expression matching

**Features**:
- Blendshape analysis
- Expression matching algorithms
- Confidence scoring

### 3. API Integration
**Location**: `/app/api/score/route.ts`
**Purpose**: Gemini API integration for enhanced verification

## Data Flow

1. **Challenge Initialization**:
   ```
   User Load → Random Challenge Selection → Display Emoji
   ```

2. **Verification Flow**:
   ```
   Capture Photo → Local Analysis (MediaPipe) → 
   [Optional] Cloud Analysis (Gemini) → Result Display
   ```

## Performance Considerations

### Current Optimizations
1. Client-side ML processing
2. Efficient camera handling
3. Lazy loading of ML models
4. Fallback mechanisms

### Potential Improvements
1. Model preloading
2. WebAssembly integration
3. Progressive enhancement
4. Caching strategies

## Security Considerations

### Current Measures
1. Client-side verification
2. Multiple verification engines
3. Confidence thresholds

### Recommended Enhancements
1. Rate limiting
2. Session-based challenge tracking
3. Enhanced anti-spoofing measures

## Known Issues and Solutions

1. **Hydration Mismatch**
   - Issue: Server/Client rendering differences
   - Solution: Implemented client-side mounting check

2. **Performance Impact**
   - Issue: ML model loading time
   - Solution: Loading state feedback

3. **Accessibility**
   - Issue: Limited alternatives for users unable to use facial expressions
   - Recommendation: Implement alternative verification methods

## Future Enhancements

1. **Technical Improvements**
   - WebRTC optimization
   - Progressive Web App support
   - Offline capabilities
   - WebGL acceleration

2. **Feature Additions**
   - Multi-face detection
   - Expression sequence challenges
   - Accessibility options
   - Analytics dashboard

3. **Security Enhancements**
   - Liveness detection
   - Anti-spoofing measures
   - Session management

## Development Guidelines

### Best Practices
1. Use TypeScript strictly
2. Follow React hooks best practices
3. Implement error boundaries
4. Write comprehensive tests

### Code Style
1. Use functional components
2. Implement proper error handling
3. Document complex logic
4. Follow consistent naming conventions

## Testing Strategy

### Current Coverage
1. Component rendering
2. Expression evaluation
3. API integration

### Recommended Additions
1. End-to-end tests
2. Performance benchmarks
3. Accessibility tests
4. Cross-browser testing

## Deployment Considerations

### Requirements
1. Node.js environment
2. WebGL support
3. Camera access
4. API keys (if using Gemini)

### Environment Variables
1. `NEXT_PUBLIC_API_KEY`
2. `NEXT_PUBLIC_MODEL_PATH`
3. `NEXT_PUBLIC_API_ENDPOINT`

## Monitoring and Maintenance

### Key Metrics
1. Verification success rate
2. Average completion time
3. Error rates
4. API response times

### Maintenance Tasks
1. Regular dependency updates
2. ML model updates
3. Performance monitoring
4. Security audits

## Integration Guide

### Basic Implementation
```typescript
import { EmoCaptcha } from '@/components'

function App() {
  const handleVerified = () => {
    // Handle successful verification
  }

  return <EmoCaptcha onVerified={handleVerified} />
}
```

### Advanced Configuration
```typescript
<EmoCaptcha
  onVerified={handleVerified}
  className="custom-class"
  config={{
    threshold: 0.8,
    timeout: 30000,
    retries: 3
  }}
/>
```

## Troubleshooting

### Common Issues
1. Camera access denied
2. Model loading failures
3. Expression detection issues
4. Browser compatibility

### Debug Tools
1. Browser console logging
2. Performance profiling
3. Network request monitoring
4. State management debugging

## References

### Documentation
1. [MediaPipe Face Landmarker](https://developers.google.com/mediapipe/solutions/vision/face_landmarker)
2. [Next.js Documentation](https://nextjs.org/docs)
3. [Tailwind CSS](https://tailwindcss.com/docs)

### Related Projects
1. [FaceMesh](https://github.com/tensorflow/tfjs-models/tree/master/face-landmarks-detection)
2. [MediaPipe Solutions](https://developers.google.com/mediapipe/solutions)
