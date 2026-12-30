type Props = {current: "simple" |
					   "nested" |
					   "transfer" |
					   "types" |
					   "advanced",
			  reset: () => void};


export function Heading({current, reset}: Props)
{
	return (
		<div className="heading">
			<div>
				<nav aria-label="React demos">
					<a aria-current={current === "simple" ?
									 "page" :
									 undefined}
					   href="./">
						Simple lists
					</a>

					<a aria-current={current === "nested" ?
									 "page" :
									 undefined}
					   href="./nested.html">
						Nested lists
					</a>

					<a aria-current={current === "transfer" ?
									 "page" :
									 undefined}
					   href="./transfer.html">
						Transfer lists
					</a>

					<a aria-current={current === "types" ?
									 "page" :
									 undefined}
					   href="./types.html">
						Types
					</a>

					<a aria-current={current === "advanced" ?
									 "page" :
									 undefined}
					   href="./advanced.html">
						Advanced
					</a>
				</nav>
				<h1>React</h1>
			</div>

			<button id="reset"
					onClick={reset}
					type="button">
				<svg aria-hidden="true"
					 viewBox="0 0 24 24">
					<path d="M4 4v6h6M4 10a8 8 0 1 1 1 7" />
				</svg>
				Reset
			</button>
		</div>
	);
}
