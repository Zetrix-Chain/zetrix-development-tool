## Unreleased

> Security fixes for the ZTP-20 templates

### Bug Fixes
* ZTP-20 library: every function that takes an amount (`transfer`, `transferFrom`, `approve`, `permit`, `burn`, `burnFrom`, `p.mint`, `p.burn`, `p.update`, `p.spendAllowance`, `p.approve`) now checks `stoI256Check` and `value > 0` (`>= 0` for approvals). Previously `transfer(victim, "-N")` and `transferFrom` with a negative value moved tokens from the recipient to the caller.
* ZTP-20 specs: `mint`, `burn`, `pause` and `unpause` are now restricted to the contract owner (issuer) via the new `p.validateOwner()` helper. Previously any account could call them.
* README: added a warning that the specs are templates and privileged entry points must keep an access check.

## [1.1.0](https://github.com/Zetrix-Chain/zetrix-development-tool) (2025-01-06)

> Description

### New Features
* Add TEST_INVOKE and TEST_QUERY to easily manage unit test
* Move built-in function to internal folder
* Added all Zetrix contract built-in function as reference

## [1.0.0](https://github.com/Zetrix-Chain/zetrix-development-tool) (2025-01-02)

> Description

### New Features
* Initial release
