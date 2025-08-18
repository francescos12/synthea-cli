/**
 * AutoCompletionManager - Shell completion support for Synthea CLI
 * 
 * Features:
 * - Bash completion script generation
 * - Zsh completion script generation  
 * - Fish completion script generation
 * - Dynamic parameter completion based on discovery
 * - Context-aware suggestions
 */

const { ParameterDiscovery } = require('./ParameterDiscovery');
const { RichHelpManager } = require('./RichHelpManager');

class AutoCompletionManager {
  constructor() {
    this.discovery = new ParameterDiscovery();
    this.richHelp = new RichHelpManager();
  }

  /**
   * Generate completion data for all supported shells
   * @returns {object} Completion data for different shells
   */
  generateCompletionData() {
    const allParams = this.discovery.getAllParameters();
    const completionData = {
      commands: this.getCommands(),
      flags: this.getAllFlags(),
      categories: Object.keys(allParams),
      configKeys: this.discovery.getAllConfigKeys(),
      states: this.getUSStates(),
      exporters: this.getExporters(),
      genders: ['M', 'F'],
      examples: this.getExampleValues()
    };

    return {
      bash: this.generateBashCompletion(completionData),
      zsh: this.generateZshCompletion(completionData),
      fish: this.generateFishCompletion(completionData),
      data: completionData
    };
  }

  /**
   * Get all available CLI commands
   * @returns {string[]} Array of command names
   */
  getCommands() {
    return [
      'generate', 'gen',
      'config', 'info', 'quick', 'help', 'params'
    ];
  }

  /**
   * Get all available subcommands
   * @returns {object} Subcommands organized by parent command
   */
  getSubcommands() {
    return {
      config: ['show', 'set-path', 'validate'],
      quick: ['demo', 'single'],
      help: [],
      params: []
    };
  }

  /**
   * Get all parameter flags from discovery
   * @returns {string[]} Array of all flags
   */
  getAllFlags() {
    const flags = new Set();
    const allParams = this.discovery.getAllParameters();

    // Add CLI-specific flags
    flags.add('-h');
    flags.add('--help');
    flags.add('--version');
    flags.add('--verbose');
    flags.add('--dry-run');
    flags.add('-o');
    flags.add('--output-dir');

    // Add help command flags
    flags.add('--synthea');
    flags.add('--full');
    flags.add('--examples');
    flags.add('--mapping');
    flags.add('--category');
    flags.add('--search');
    flags.add('--validation');
    flags.add('--config');
    flags.add('--export');
    flags.add('--advanced');

    // Add params command flags
    flags.add('--list');
    flags.add('--validate');
    flags.add('--export-config');

    // Add all discovered parameters
    Object.values(allParams).forEach(category => {
      Object.values(category.parameters).forEach(param => {
        if (param.flag && param.flag !== 'positional') {
          flags.add(param.flag);
        }
        if (param.configKey) {
          flags.add(`--${param.configKey}`);
        }
      });
    });

    return Array.from(flags).sort();
  }

  /**
   * Get valid exporters
   * @returns {string[]} Array of exporter names
   */
  getExporters() {
    return [
      'fhir', 'fhir_stu3', 'fhir_dstu2', 'csv', 'json', 'text', 'ccda',
      'cdw', 'bfd', 'cpcds', 'clinical_note', 'symptoms'
    ];
  }

  /**
   * Get US states for location completion
   * @returns {string[]} Array of US state names
   */
  getUSStates() {
    return [
      'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado',
      'Connecticut', 'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho',
      'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana',
      'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota',
      'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada',
      'New Hampshire', 'New Jersey', 'New Mexico', 'New York',
      'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon',
      'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
      'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington',
      'West Virginia', 'Wisconsin', 'Wyoming'
    ];
  }

  /**
   * Get example values for common parameters
   * @returns {object} Example values by parameter type
   */
  getExampleValues() {
    return {
      population: ['1', '10', '100', '1000', '5000'],
      seed: ['12345', '67890', '11111', '99999'],
      age: ['0-18', '18-65', '25-45', '65-100'],
      timestep: ['86400000', '604800000', '2592000000'],
      years: ['1', '5', '10', '15', '20'],
      probability: ['0.0', '0.1', '0.5', '0.8', '1.0'],
      threads: ['1', '2', '4', '8', '-1']
    };
  }

  /**
   * Generate Bash completion script
   * @param {object} data - Completion data
   * @returns {string} Bash completion script
   */
  generateBashCompletion(data) {
    return `#!/bin/bash
# Synthea CLI Bash Completion Script
# Generated automatically - do not edit manually

_synthea_cli_completion() {
    local cur prev opts
    COMPREPLY=()
    cur="\${COMP_WORDS[COMP_CWORD]}"
    prev="\${COMP_WORDS[COMP_CWORD-1]}"
    
    # Main commands
    local commands="${data.commands.join(' ')}"
    
    # All flags
    local flags="${data.flags.join(' ')}"
    
    # Categories for help command
    local categories="${data.categories.join(' ')}"
    
    # Exporters
    local exporters="${data.exporters.join(' ')}"
    
    # US States  
    local states="${data.states.join(' ')}"
    
    # Config subcommands
    local config_commands="${this.getSubcommands().config.join(' ')}"
    
    # Quick subcommands
    local quick_commands="${this.getSubcommands().quick.join(' ')}"

    # Context-aware completion
    case "\${prev}" in
        synthea-cli)
            COMPREPLY=( \$(compgen -W "\${commands}" -- \${cur}) )
            return 0
            ;;
        generate|gen)
            if [[ \${cur} == -* ]]; then
                COMPREPLY=( \$(compgen -W "\${flags}" -- \${cur}) )
            else
                # Suggest numbers for population or states
                if [[ \${cur} =~ ^[0-9]*$ ]]; then
                    COMPREPLY=( \$(compgen -W "${data.examples.population.join(' ')}" -- \${cur}) )
                else
                    COMPREPLY=( \$(compgen -W "\${states}" -- \${cur}) )
                fi
            fi
            return 0
            ;;
        config)
            COMPREPLY=( \$(compgen -W "\${config_commands}" -- \${cur}) )
            return 0
            ;;
        quick)
            COMPREPLY=( \$(compgen -W "\${quick_commands}" -- \${cur}) )
            return 0
            ;;
        --category)
            COMPREPLY=( \$(compgen -W "\${categories}" -- \${cur}) )
            return 0
            ;;
        --exporter)
            COMPREPLY=( \$(compgen -W "\${exporters}" -- \${cur}) )
            return 0
            ;;
        --gender|-g)
            COMPREPLY=( \$(compgen -W "${data.genders.join(' ')}" -- \${cur}) )
            return 0
            ;;
        --seed|--clinicianSeed|--singlePersonSeed)
            COMPREPLY=( \$(compgen -W "${data.examples.seed.join(' ')}" -- \${cur}) )
            return 0
            ;;
        --age|-a)
            COMPREPLY=( \$(compgen -W "${data.examples.age.join(' ')}" -- \${cur}) )
            return 0
            ;;
        --population|-p)
            COMPREPLY=( \$(compgen -W "${data.examples.population.join(' ')}" -- \${cur}) )
            return 0
            ;;
        --state|-s)
            COMPREPLY=( \$(compgen -W "\${states}" -- \${cur}) )
            return 0
            ;;
        --output-dir|-o)
            COMPREPLY=( \$(compgen -d -- \${cur}) )
            return 0
            ;;
        *)
            if [[ \${cur} == -* ]]; then
                COMPREPLY=( \$(compgen -W "\${flags}" -- \${cur}) )
            else
                COMPREPLY=( \$(compgen -W "\${commands}" -- \${cur}) )
            fi
            return 0
            ;;
    esac
}

# Register completion
complete -F _synthea_cli_completion synthea-cli

# Export for sourcing
export -f _synthea_cli_completion`;
  }

  /**
   * Generate Zsh completion script
   * @param {object} data - Completion data
   * @returns {string} Zsh completion script
   */
  generateZshCompletion(data) {
    return `#compdef synthea-cli
# Synthea CLI Zsh Completion Script
# Generated automatically - do not edit manually

_synthea_cli() {
    local context curcontext="$curcontext" state line
    typeset -A opt_args

    _arguments -C \\
        '1: :_synthea_cli_commands' \\
        '*::arg:->args' \\
        && return 0

    case $state in
        args)
            case $words[1] in
                generate|gen)
                    _synthea_cli_generate
                    ;;
                config)
                    _synthea_cli_config
                    ;;
                quick)
                    _synthea_cli_quick
                    ;;
                help)
                    _synthea_cli_help
                    ;;
                params)
                    _synthea_cli_params
                    ;;
            esac
            ;;
    esac
}

_synthea_cli_commands() {
    local commands
    commands=(
        'generate:Generate synthetic patient data'
        'gen:Alias for generate'
        'config:Manage configuration'
        'info:Show installation information'
        'quick:Quick generation presets'
        'help:Show comprehensive help'
        'params:Parameter discovery and analysis'
    )
    _describe 'command' commands
}

_synthea_cli_generate() {
    _arguments \\
        '(-p --population)'{-p,--population}'[Population size]:population:(${data.examples.population.join(' ')})' \\
        '(-s --state)'{-s,--state}'[State]:state:(${data.states.join(' ')})' \\
        '(-c --city)'{-c,--city}'[City]:city:' \\
        '(-o --output-dir)'{-o,--output-dir}'[Output directory]:directory:_directories' \\
        '--seed[Random seed]:seed:(${data.examples.seed.join(' ')})' \\
        '(-g --gender)'{-g,--gender}'[Gender]:gender:(${data.genders.join(' ')})' \\
        '(-a --age)'{-a,--age}'[Age range]:age:(${data.examples.age.join(' ')})' \\
        '--modules[Modules]:modules:' \\
        '--keep-patients[Keep patients file]:file:_files' \\
        '--exporter[Exporters]:exporters:(${data.exporters.join(' ')})' \\
        '--verbose[Verbose output]' \\
        '--dry-run[Show command without executing]' \\
        '*:population or state:(${data.examples.population.join(' ')} ${data.states.join(' ')})'
}

_synthea_cli_config() {
    _arguments \\
        '1: :(show set-path validate)' \\
        '*::arg:_files'
}

_synthea_cli_quick() {
    _arguments \\
        '1: :(demo single)' \\
        '(-o --output-dir)'{-o,--output-dir}'[Output directory]:directory:_directories'
}

_synthea_cli_help() {
    _arguments \\
        '--synthea[Include Synthea native help]' \\
        '--full[Complete documentation]' \\
        '--examples[Detailed examples]' \\
        '--mapping[Parameter mapping]' \\
        '--category[Category help]:category:(${data.categories.join(' ')})' \\
        '--search[Search parameters]:keyword:' \\
        '--validation[Validation rules]' \\
        '--config[Configuration options]' \\
        '--export[Export options]' \\
        '--advanced[Advanced parameters]'
}

_synthea_cli_params() {
    _arguments \\
        '--list[List all parameters]' \\
        '--category[Show category]:category:(${data.categories.join(' ')})' \\
        '--search[Search parameters]:keyword:' \\
        '--validate[Validate parameter]:param=value:' \\
        '--examples[Show examples]:parameter:' \\
        '--export-config[Export configuration template]'
}

_synthea_cli "$@"`;
  }

  /**
   * Generate Fish completion script
   * @param {object} data - Completion data
   * @returns {string} Fish completion script
   */
  generateFishCompletion(data) {
    return `# Synthea CLI Fish Completion Script
# Generated automatically - do not edit manually

# Main commands
complete -c synthea-cli -f -n '__fish_use_subcommand' -a 'generate' -d 'Generate synthetic patient data'
complete -c synthea-cli -f -n '__fish_use_subcommand' -a 'gen' -d 'Alias for generate'
complete -c synthea-cli -f -n '__fish_use_subcommand' -a 'config' -d 'Manage configuration'
complete -c synthea-cli -f -n '__fish_use_subcommand' -a 'info' -d 'Show installation information'
complete -c synthea-cli -f -n '__fish_use_subcommand' -a 'quick' -d 'Quick generation presets'
complete -c synthea-cli -f -n '__fish_use_subcommand' -a 'help' -d 'Show comprehensive help'
complete -c synthea-cli -f -n '__fish_use_subcommand' -a 'params' -d 'Parameter discovery and analysis'

# Generate command options
complete -c synthea-cli -f -n '__fish_seen_subcommand_from generate gen' -s p -l population -d 'Population size' -a '${data.examples.population.join(' ')}'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from generate gen' -s s -l state -d 'State' -a '${data.states.join(' ')}'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from generate gen' -s c -l city -d 'City'
complete -c synthea-cli -r -n '__fish_seen_subcommand_from generate gen' -s o -l output-dir -d 'Output directory'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from generate gen' -l seed -d 'Random seed' -a '${data.examples.seed.join(' ')}'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from generate gen' -s g -l gender -d 'Gender' -a '${data.genders.join(' ')}'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from generate gen' -s a -l age -d 'Age range' -a '${data.examples.age.join(' ')}'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from generate gen' -l modules -d 'Modules'
complete -c synthea-cli -r -n '__fish_seen_subcommand_from generate gen' -l keep-patients -d 'Keep patients file'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from generate gen' -l exporter -d 'Exporters' -a '${data.exporters.join(' ')}'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from generate gen' -l verbose -d 'Verbose output'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from generate gen' -l dry-run -d 'Show command without executing'

# Config subcommands
complete -c synthea-cli -f -n '__fish_seen_subcommand_from config' -a 'show' -d 'Show current configuration'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from config' -a 'set-path' -d 'Set Synthea installation path'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from config' -a 'validate' -d 'Validate Synthea installation'

# Quick subcommands
complete -c synthea-cli -f -n '__fish_seen_subcommand_from quick' -a 'demo' -d 'Generate demo data'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from quick' -a 'single' -d 'Generate single patient'
complete -c synthea-cli -r -n '__fish_seen_subcommand_from quick' -s o -l output-dir -d 'Output directory'

# Help command options
complete -c synthea-cli -f -n '__fish_seen_subcommand_from help' -l synthea -d 'Include Synthea native help'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from help' -l full -d 'Complete documentation'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from help' -l examples -d 'Detailed examples'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from help' -l mapping -d 'Parameter mapping'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from help' -l category -d 'Category help' -a '${data.categories.join(' ')}'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from help' -l search -d 'Search parameters'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from help' -l validation -d 'Validation rules'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from help' -l config -d 'Configuration options'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from help' -l export -d 'Export options'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from help' -l advanced -d 'Advanced parameters'

# Params command options
complete -c synthea-cli -f -n '__fish_seen_subcommand_from params' -l list -d 'List all parameters'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from params' -l category -d 'Show category' -a '${data.categories.join(' ')}'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from params' -l search -d 'Search parameters'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from params' -l validate -d 'Validate parameter'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from params' -l examples -d 'Show examples'
complete -c synthea-cli -f -n '__fish_seen_subcommand_from params' -l export-config -d 'Export configuration template'

# Global options
complete -c synthea-cli -f -s h -l help -d 'Show help'
complete -c synthea-cli -f -l version -d 'Show version'`;
  }

  /**
   * Generate installation instructions for completions
   * @returns {object} Installation instructions for each shell
   */
  generateInstallationInstructions() {
    return {
      bash: {
        global: '# Add to ~/.bashrc or ~/.bash_profile:\nsource <(synthea-cli completion bash)',
        local: '# Save completion script:\nsynthea-cli completion bash > ~/.synthea-cli-completion.bash\n# Add to ~/.bashrc:\nsource ~/.synthea-cli-completion.bash'
      },
      zsh: {
        global: '# Add to ~/.zshrc:\nautoload -U compinit && compinit\nsource <(synthea-cli completion zsh)',
        local: '# Save completion script:\nsynthea-cli completion zsh > ~/.synthea-cli-completion.zsh\n# Add to ~/.zshrc:\nsource ~/.synthea-cli-completion.zsh'
      },
      fish: {
        global: '# Install completion:\nsynthea-cli completion fish | source',
        local: '# Save completion script:\nsynthea-cli completion fish > ~/.config/fish/completions/synthea-cli.fish'
      }
    };
  }

  /**
   * Get completion script for specified shell
   * @param {string} shell - Shell type (bash, zsh, fish)
   * @returns {string} Completion script
   */
  getCompletionScript(shell) {
    const data = this.generateCompletionData();
    
    switch (shell.toLowerCase()) {
      case 'bash':
        return data.bash;
      case 'zsh':
        return data.zsh;
      case 'fish':
        return data.fish;
      default:
        throw new Error(`Unsupported shell: ${shell}. Supported shells: bash, zsh, fish`);
    }
  }

  /**
   * Generate contextual suggestions based on current input
   * @param {string[]} args - Current command line arguments
   * @param {number} cursorPosition - Current cursor position
   * @returns {string[]} Array of suggestions
   */
  getContextualSuggestions(args, cursorPosition) {
    const suggestions = [];
    const currentArg = args[cursorPosition] || '';
    const previousArg = args[cursorPosition - 1] || '';

    // Command-specific suggestions
    if (args.length === 1 || (args.length === 2 && currentArg.startsWith('-'))) {
      return this.getCommands();
    }

    // Flag-specific suggestions
    switch (previousArg) {
      case '--category':
        return Object.keys(this.discovery.getAllParameters());
      case '--exporter':
        return this.getExporters();
      case '--gender':
      case '-g':
        return ['M', 'F'];
      case '--state':
      case '-s':
        return this.getUSStates();
      case '--population':
      case '-p':
        return this.getExampleValues().population;
      case '--age':
      case '-a':
        return this.getExampleValues().age;
      case '--seed':
        return this.getExampleValues().seed;
      default:
        if (currentArg.startsWith('-')) {
          return this.getAllFlags().filter(flag => flag.startsWith(currentArg));
        }
        return [];
    }
  }
}

module.exports = { AutoCompletionManager };