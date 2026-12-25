import Link from 'next/link';

export default function NotFound() {
  return <main className="missing"><h1>This page does not exist.</h1><Link className="btn" href="/">Back to the gallery</Link></main>;
}
