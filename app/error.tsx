"use client";
export default function Err({ reset }: { reset: () => void }) { return <div className="narrow"><h1>That didn't load</h1><p>Nothing was lost. Try again.</p><button className="btn" onClick={reset}>Try again</button></div>; }
