# Language Lens — Solidity

**FOLD-M.** Medium-depth and plausible; no evidence of a Solidity project of
Edho's own yet.

**Detect.** `.sol` files, `foundry.toml`, `hardhat.config.*`, `truffle-
config.js`, or `contracts/` with `pragma solidity`. Identify the target chain
(EVM mainnet, an L2, or another EVM chain) since opcode and gas behaviour
differ.

**Boundary — read before flagging anything.** **The security criteria for
smart contracts (reentrancy and checks-effects-interactions, access control,
oracle and price manipulation, front-running, signature replay, upgradeability
risk) live in `security-review-edho-ferdian/references/language-specific.md`
§"Smart contracts (Solidity/EVM)"; this lens does not repeat them.** Load
that section for any contract that holds value. This lens covers **language
and tooling correctness, gas, storage layout, events, upgrade mechanics and
test discipline**. Anything that can lose user funds is escalated, not merely
noted.

**Code placement.** Findings land as **CQ-29 (Solidity correctness, gas and
upgrade anti-patterns)** under Domain 1; gas claims under Domain 3 with the
same tag.

---

## Ground-truth commands

```bash
forge build --sizes                       # compiles; contract size vs the 24 KB limit
forge test -vvv --gas-report
forge test --fuzz-runs 5000               # fuzz properties
forge snapshot --check                    # gas regression
forge inspect <Contract> storage-layout   # upgrade-safety: compare before/after
slither . --exclude-dependencies          # static analysis
solhint 'contracts/**/*.sol'              # lint
forge fmt --check
# Hardhat equivalents: npx hardhat compile && npx hardhat test && npx hardhat size-contracts
```

A claim of exploitability needs a failing test (a Foundry PoC), not a reading.
Gas claims need a `--gas-report` or snapshot diff.

---

## Lens criteria

### CRITICAL

- **Storage layout change in an upgradeable contract**: inserting, reordering
  or retyping a state variable in a proxy implementation, or using a
  constructor instead of an `initializer`. Compare `forge inspect ...
  storage-layout`; use the OpenZeppelin upgrades plugin checks. **CQ-29.**
- **Unprotected `initialize`** (callable by anyone, or callable twice) on a
  proxy implementation or clone; implementation left uninitialized without
  `_disableInitializers()`. **CQ-29.** (Access-control detail: security
  section.)
- **`delegatecall`/`selfdestruct`/low-level `call` with unchecked result or
  untrusted target**. **CQ-29.** (Escalate.)

### HIGH

- **Unchecked return values** of low-level `call`, `send`, or ERC-20
  `transfer`/`approve` that return `false` (or nothing, for some tokens); use
  `SafeERC20` and check `call` success. **CQ-29.**
- **Token assumptions**: assuming 18 decimals, assuming `transfer` moves the
  exact amount (fee-on-transfer, rebasing tokens), assuming a standard return
  value. **CQ-29.**
- **Precision loss**: division before multiplication, integer rounding that
  favours the caller, no explicit rounding direction. Solidity ≥ 0.8
  reverts on overflow, but `unchecked {}` blocks and casts (`uint128(x)`)
  still truncate or wrap. **CQ-29.**
- **Loops over unbounded user-controlled arrays**: gas denial of service and
  stuck funds; use pull payments or pagination. **CQ-29.**
- **`tx.origin` for authorization**, `block.timestamp`/`blockhash` as
  randomness, `msg.value` reused inside a loop or `multicall`. **CQ-29.**
- **Missing events for state changes** that off-chain systems index
  (ownership, parameters, balances), or events emitted before the state change
  is final. **CQ-29.**
- **Compiler/pragma hygiene**: floating `pragma ^0.8.0` in deployed code (pin
  the audited version), optimizer settings differing between test and deploy,
  `via_ir` toggled without re-testing. **CQ-29.**
- **Visibility and mutability**: public functions that should be `external`
  with `calldata`; missing `view`/`pure`; state variables public by default
  exposing internals; no custom error use where the project's convention
  prefers them. **CQ-29.**

### MEDIUM

- **Gas inefficiency** (only after measurement): repeated `SLOAD`s of the same
  storage variable in a function (cache in memory), `uint8` packing that
  costs more than it saves outside structs, `storage` structs copied to
  `memory`, string revert messages instead of custom errors, `i++` in loops
  where `unchecked { ++i; }` is safe. **CQ-29.**
- **Struct packing and variable ordering** wasting slots; mappings of arrays
  where a mapping of mappings is cheaper. **CQ-29.**
- **Inheritance**: linearization surprises with multiple inheritance, `virtual`
  and `override` omitted, shadowed state variables, a base contract with
  logic that should be a library. **CQ-29.**
- **Magic numbers and addresses hard-coded** (token addresses, fee basis
  points) instead of constructor/immutable/constant values with names.
  **CQ-29.**
- **NatSpec** missing on external functions; unclear revert reasons.
  **CQ-29.**
- **Dependencies**: vendored copies of libraries instead of pinned imports,
  unaudited forks of OpenZeppelin code. **CQ-29.**

---

## Testing lens

- Foundry unit tests plus **fuzz** and **invariant** tests (`invariant_`
  functions) for accounting properties, e.g. "sum of balances equals total
  supply".
- Fork tests against a pinned block for any integration with a live protocol
  or token.
- Tests for the revert paths and access-control failures, not only success.
- Coverage (`forge coverage`) is a floor, not a proof; branches that handle
  value need explicit tests.

---

## False-positive traps

- `unchecked` arithmetic where an earlier `require`/explicit bound makes
  overflow impossible, ideally commented, is the standard gas optimization.
- A floating pragma in a library intended to be consumed (not deployed as is)
  is acceptable; deployed contracts should pin.
- `tx.origin == msg.sender` as an anti-contract-caller check is a known (if
  debated) pattern, different from authorization by `tx.origin`.
- A looping function over a bounded, owner-controlled array (a fixed list of
  five reward tokens) is fine.

## Escalate to general domain when…

- Funds can be lost, locked or re-entered: `security-review-edho-ferdian`
  (smart-contract section) and treat as blocking.
- An exploit claim needs a PoC test: write it in Foundry, do not assert it
  from reading.
- Build or compiler errors: `build-fix-edho-ferdian`.

---

## Usage

**When it loads.** `.sol` files, `foundry.toml` or a Hardhat config in scope.

**Example invocations.**

- ID: "review kontrak Solidity ini sebelum deploy"
- ID: "cek apakah upgrade ini aman buat storage layout"
- EN: "review this ERC-20 vault contract for correctness and gas"
- EN: "audit the proxy upgrade for storage collisions"

**Parameters.**

| Name | Required | Values | Default |
|---|---|---|---|
| `holds_value` | recommended | `yes`, `no` (`yes` always loads the security section) | asked once if unclear |
| `upgradeable` | optional | `none`, `transparent`, `uups`, `beacon`, `diamond` | detected |
| `chain` | optional | `ethereum`, `l2`, `other-evm` | `ethereum` |
| `scope` | optional | `diff`, path, `repo` | `diff` |

**Worked example.**

```solidity
pragma solidity ^0.8.0;

contract Vault is Initializable {
    address public owner;
    mapping(address => uint256) public shares;
    uint256 public totalAssets;          // new in v2, inserted above `fee`
    uint256 public fee;

    function initialize() external { owner = msg.sender; }

    function withdraw(IERC20 token, uint256 amount) external {
        shares[msg.sender] -= amount;
        token.transfer(msg.sender, amount);
    }
}
```

- **[CRITICAL, CQ-29]** `totalAssets` is inserted before `fee` in an
  already-deployed proxy implementation, shifting storage so `fee` reads the
  wrong slot; append new variables only. Confirm with `forge inspect
  storage-layout` diff.
- **[CRITICAL, CQ-29]** `initialize` has no `initializer` modifier: anyone can
  call it again and take ownership. Escalated to the security review.
- **[HIGH, CQ-29]** `token.transfer` return value is ignored and fee-on-
  transfer tokens send less than `amount`; use `SafeERC20` and measure the
  balance delta. Floating `^0.8.0` pragma on a deployed contract.
