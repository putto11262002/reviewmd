#!/bin/bash

################################################################################
# Shadcn UI Symlinks Setup Script
# Creates read-only symlinks from .claude/shadcn/ to the shadcn-ui directory
#
# Usage:
#   ./setup-shadcn-symlinks.sh [path-to-shadcn-ui-root]
#
# Examples:
#   ./setup-shadcn-symlinks.sh                            # Auto-detect from current dir
#   ./setup-shadcn-symlinks.sh ./shadcn-ui               # Specify relative path
#   ./setup-shadcn-symlinks.sh /absolute/path/to/shadcn-ui # Use absolute path
################################################################################

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Current working directory
CURRENT_DIR="$(pwd)"

# Target directory where symlinks will be created (always .claude/shadcn in current dir)
CLAUDE_DIR="$CURRENT_DIR/.claude"
SHADCN_CLAUDE_DIR="$CLAUDE_DIR/shadcn"

# Parse command line argument for shadcn-ui root
if [ -n "$1" ]; then
    # User provided a path
    SHADCN_UI_ROOT="$1"
else
    # Auto-detect: check common locations
    if [ -d "./shadcn-ui" ]; then
        SHADCN_UI_ROOT="./shadcn-ui"
    elif [ -d "../shadcn-ui" ]; then
        SHADCN_UI_ROOT="../shadcn-ui"
    elif [ -d "../../shadcn-ui" ]; then
        SHADCN_UI_ROOT="../../shadcn-ui"
    else
        print_error "Could not auto-detect shadcn-ui directory"
        echo "Please specify the path explicitly:"
        echo "  $0 /path/to/shadcn-ui"
        exit 1
    fi
fi

# Convert to absolute path
SHADCN_UI_ROOT="$(cd "$SHADCN_UI_ROOT" 2>/dev/null && pwd)" || {
    print_error "Invalid shadcn-ui path: $SHADCN_UI_ROOT"
    exit 1
}

# shadcn-ui source paths
SHADCN_UI_DIR="$SHADCN_UI_ROOT"
COMPONENTS_DOCS_DIR="$SHADCN_UI_DIR/apps/v4/content/docs/components"
BLOCKS_REGISTRY_DIR="$SHADCN_UI_DIR/apps/v4/registry/new-york-v4/blocks"

# Target paths
COMPONENTS_INDEX_TARGET="$SHADCN_CLAUDE_DIR/components.md"
COMPONENTS_DIR_TARGET="$SHADCN_CLAUDE_DIR/components"
BLOCKS_DIR_TARGET="$SHADCN_CLAUDE_DIR/blocks"

################################################################################
# Helper Functions
################################################################################

print_header() {
    echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ $1${NC}"
}

check_source_exists() {
    if [ ! -e "$1" ]; then
        print_error "Source path does not exist: $1"
        return 1
    fi
    return 0
}

create_readonly_symlink() {
    local source="$1"
    local target="$2"
    local item_name="$3"

    # Remove existing target if it exists
    if [ -e "$target" ] || [ -L "$target" ]; then
        print_warning "Removing existing $item_name: $target"
        rm -rf "$target"
    fi

    # Create parent directory if it doesn't exist
    local parent_dir
    parent_dir="$(dirname "$target")"
    if [ ! -d "$parent_dir" ]; then
        mkdir -p "$parent_dir"
    fi

    # Create symlink
    ln -s "$source" "$target"

    # Remove write permissions from the symlink itself
    chmod a-w "$target"

    print_success "Created read-only symlink: $target → $source"
}

################################################################################
# Validation Functions
################################################################################

validate_paths() {
    print_header "Validating Paths"

    local all_valid=true

    # Check if we're in the correct directory
    if [ ! -d "$SHADCN_UI_DIR" ]; then
        print_error "shadcn-ui directory not found at: $SHADCN_UI_DIR"
        all_valid=false
    else
        print_success "Found shadcn-ui directory"
    fi

    # Check components docs
    if [ ! -d "$COMPONENTS_DOCS_DIR" ]; then
        print_error "Components docs not found at: $COMPONENTS_DOCS_DIR"
        all_valid=false
    else
        print_success "Found components docs directory"
    fi

    # Check blocks registry
    if [ ! -d "$BLOCKS_REGISTRY_DIR" ]; then
        print_error "Blocks registry not found at: $BLOCKS_REGISTRY_DIR"
        all_valid=false
    else
        print_success "Found blocks registry directory"
    fi

    # Check if components index exists
    if [ ! -f "$COMPONENTS_DOCS_DIR/index.mdx" ]; then
        print_error "Components index.mdx not found at: $COMPONENTS_DOCS_DIR/index.mdx"
        all_valid=false
    else
        print_success "Found components index.mdx"
    fi

    if [ "$all_valid" = false ]; then
        print_error "Path validation failed. Please run this script from the packages/ui directory."
        exit 1
    fi

    echo ""
}

################################################################################
# Setup Functions
################################################################################

setup_components_index() {
    print_header "Setting Up Components Index"

    local source="$COMPONENTS_DOCS_DIR/index.mdx"
    local target="$COMPONENTS_INDEX_TARGET"

    check_source_exists "$source" || exit 1
    create_readonly_symlink "$source" "$target" "components index"

    echo ""
}

setup_components_directory() {
    print_header "Setting Up Components Directory"

    local source="$COMPONENTS_DOCS_DIR"
    local target="$COMPONENTS_DIR_TARGET"

    check_source_exists "$source" || exit 1
    create_readonly_symlink "$source" "$target" "components directory"

    # Show some examples of what's linked
    print_info "Example components linked:"
    ls "$source" | head -10 | while read -r file; do
        echo "  - $file"
    done
    local total
    total=$(find "$source" -name "*.mdx" | wc -l | tr -d ' ')
    print_info "Total: $total component documentation files"

    echo ""
}

setup_blocks_directory() {
    print_header "Setting Up Blocks Directory"

    local source="$BLOCKS_REGISTRY_DIR"
    local target="$BLOCKS_DIR_TARGET"

    check_source_exists "$source" || exit 1
    create_readonly_symlink "$source" "$target" "blocks directory"

    # Show some examples of what's linked
    print_info "Example blocks linked:"
    ls "$source" | grep -E "^(" | head -10 | while read -r dir; do
        if [ -d "$source/$dir" ]; then
            echo "  - $dir/"
        fi
    done
    local total
    total=$(find "$source" -maxdepth 1 -type d | tail -n +2 | wc -l | tr -d ' ')
    print_info "Total: $total block directories"

    echo ""
}

show_summary() {
    print_header "Setup Complete!"

    echo -e "${GREEN}All symlinks created successfully!${NC}"
    echo ""
    echo "Symlink Structure:"
    echo "  $COMPONENTS_INDEX_TARGET → $COMPONENTS_DOCS_DIR/index.mdx"
    echo "  $COMPONENTS_DIR_TARGET → $COMPONENTS_DOCS_DIR"
    echo "  $BLOCKS_DIR_TARGET → $BLOCKS_REGISTRY_DIR"
    echo ""
    echo -e "${YELLOW}Note: These symlinks are read-only to prevent accidental modifications.${NC}"
    echo ""
    echo "To remove the symlinks later, run:"
    echo "  rm -f $COMPONENTS_INDEX_TARGET"
    echo "  rm -f $COMPONENTS_DIR_TARGET"
    echo "  rm -f $BLOCKS_DIR_TARGET"
    echo ""
}

################################################################################
# Main Script
################################################################################

show_usage() {
    echo "Usage: $0 [path-to-shadcn-ui-root]"
    echo ""
    echo "Examples:"
    echo "  $0                                # Auto-detect shadcn-ui location"
    echo "  $0 ./shadcn-ui                   # Use relative path"
    echo "  $0 /absolute/path/to/shadcn-ui    # Use absolute path"
    echo ""
    exit 1
}

main() {
    print_header "Shadcn UI Symlinks Setup"

    echo "Current directory: $CURRENT_DIR"
    echo "shadcn-ui source: $SHADCN_UI_ROOT"
    echo ""
    echo "This script will create read-only symlinks in:"
    echo "  .claude/shadcn/components.md"
    echo "  .claude/shadcn/components/"
    echo "  .claude/shadcn/blocks/"
    echo ""
    echo "To the shadcn-ui documentation and registry."
    echo ""

    # Validate paths
    validate_paths

    # Setup symlinks
    setup_components_index
    setup_components_directory
    setup_blocks_directory

    # Show summary
    show_summary
}

# Run main function
main "$@"
