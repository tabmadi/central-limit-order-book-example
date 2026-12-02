# The toolchain, the git hooks, and the checks, per ADR-0100 and ADR-0110. The tabkit module holds every shared
# part, and this file adds the parts of the site: Bun and Biome.
{
  description = "An order book and matching engine in TypeScript on Bun, small enough to read in one sitting";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    flake-parts = {
      url = "github:hercules-ci/flake-parts";
      inputs.nixpkgs-lib.follows = "nixpkgs";
    };
    # A new version is a new tag here.
    tabkit = {
      url = "github:tabmadi/tabkit/v0.32.0";
      inputs.nixpkgs.follows = "nixpkgs";
      inputs.flake-parts.follows = "flake-parts";
      # Only the own checks of tabkit read this input, so it adds no second nixpkgs here.
      inputs.nixos-stable.follows = "nixpkgs";
    };
    # The template that this repo came from, per ADR-0102. It is not a flake, and flake.lock pins its commit.
    template = {
      url = "github:tabmadi/ts-template";
      flake = false;
    };
  };

  outputs =
    inputs@{ flake-parts, tabkit, ... }:
    flake-parts.lib.mkFlake { inherit inputs; } {
      # The bun module of tabkit holds Bun, bun2nix, the hook for bun.nix, and the check helper.
      imports = [
        tabkit.flakeModules.default
        tabkit.flakeModules.bun
      ];

      perSystem =
        {
          pkgs,
          lib,
          config,
          ...
        }:
        let
          inherit (config.tabkit.bun) check;
          # Biome finds its config in .config/ only through this flag, per ADR-0110.
          biomeConfig = "--config-path .config";
        in
        {
          tabkit.packages = [
            pkgs.biome
          ];

          # A fix stops the commit, so the engineer reviews the change and stages it.
          tabkit.hooks.biome = {
            name = "biome";
            entry = "${pkgs.biome}/bin/biome check ${biomeConfig} --write --error-on-warnings --no-errors-on-unmatched";
            files = "\\.(ts|tsx|js|jsx)$";
          };

          # tsc resolves bun-types from the top of node_modules, so the install is hoisted.
          tabkit.bun.installFlags = [ "--linker=hoisted" ];

          checks.lint-ts = check "lint-ts" [ pkgs.biome ] ''
            biome ci ${biomeConfig} --error-on-warnings .
            bun run tsc --noEmit
          '';
          checks.test = check "test" [ ] "bun test";
        };
    };
}
