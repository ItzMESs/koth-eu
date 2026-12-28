Vue.component('message', {
  template: '#message_template',
  data() {
    return {};
  },
  computed: {
    textEscaped() {
      let s = this.template ? this.template : this.templates[this.templateId];

      if (this.template) {
        //We disable templateId since we are using a direct raw template
        this.templateId = -1;
      }

      //This hack is required to preserve backwards compatability
      if (this.templateId == CONFIG.defaultTemplateId
          && this.args.length == 1) {
        s = this.templates[CONFIG.defaultAltTemplateId] //Swap out default template :/
      }

      const badged = s.indexOf('{T}') !== -1;
      s = s.replace(/{(\d+)}/g, (match, number) => {
        let arg = this.args[number];
        // badge titles: drop ^colour codes, they would close the badge early
        if (badged && number == 0 && arg != undefined) arg = String(arg).replace(/\^[0-9*_~=r]/g, '');
        const argEscaped = arg != undefined ? this.escape(arg) : match
        if (number == 0 && this.color) {
          //color is deprecated, use templates or ^1 etc.
          return this.colorizeOld(argEscaped);
        }
        return argEscaped;
      });
      if (s.indexOf('{T}') !== -1) {
        const b = this.badge(this.args[0]);
        s = s.replace('{T}', b[0]).replace('{I}', b[1]);
      }
      return this.colorize(s);
    },
  },
  methods: {
    // system message title -> [css class, icon]
    badge(title) {
      const t = String(title || '').replace(/\^[0-9*_~=r]/g, '').trim().toUpperCase();
      if (/SUCCESS|PRESTIGE|VIP|BOUGHT|DONE/.test(t)) return ['ok', 'fa-check-circle'];
      if (/ERROR|BAN|WARN|DENIED/.test(t)) return ['err', 'fa-exclamation-triangle'];
      if (/ANNOUNCE|KOTH|MAPVOTE|SERVER|NEWS/.test(t)) return ['ann', 'fa-bullhorn'];
      return ['info', 'fa-info-circle'];
    },
    colorizeOld(str) {
      return `<span style="color: rgb(${this.color[0]}, ${this.color[1]}, ${this.color[2]})">${str}</span>`
    },
    colorize(str) {
      let s = "<span>" + (str.replace(/\^([0-9])/g, (str, color) => `</span><span class="color-${color}">`)) + "</span>";

      const styleDict = {
        '*': 'font-weight: bold;',
        '_': 'text-decoration: underline;',
        '~': 'text-decoration: line-through;',
        '=': 'text-decoration: underline line-through;',
        'r': 'text-decoration: none;font-weight: normal;',
      };

      const styleRegex = /\^(\_|\*|\=|\~|\/|r)(.*?)(?=$|\^r|<\/em>)/;
      while (s.match(styleRegex)) { //Any better solution would be appreciated :P
        s = s.replace(styleRegex, (str, style, inner) => `<em style="${styleDict[style]}">${inner}</em>`)
      }
      return s.replace(/<span[^>]*><\/span[^>]*>/g, '');
    },
    escape(unsafe) {
      return String(unsafe)
       .replace(/&/g, '&amp;')
       .replace(/</g, '&lt;')
       .replace(/>/g, '&gt;')
       .replace(/"/g, '&quot;')
       .replace(/'/g, '&#039;');
    },
  },
  props: {
    templates: {
      type: Object,
    },
    args: {
      type: Array,
    },
    template: {
      type: String,
      default: null,
    },
    templateId: {
      type: String,
      default: CONFIG.defaultTemplateId,
    },
    multiline: {
      type: Boolean,
      default: false,
    },
    color: { //deprecated
      type: Array,
      default: false,
    },
  },
});
