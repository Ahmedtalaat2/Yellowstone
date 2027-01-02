import * as migration_20261130_072529_initial from './20261130_072529_initial';
import * as migration_20261130_133720_staff_usernames from './20261130_133720_staff_usernames';
import * as migration_20261219_133215_platform_phase1 from './20261219_133215_platform_phase1';
import * as migration_20261219_135100_platform_phase3 from './20261219_135100_platform_phase3';
import * as migration_20261219_135827_platform_phase4 from './20261219_135827_platform_phase4';
import * as migration_20261219_140446_platform_phase5 from './20261219_140446_platform_phase5';
import * as migration_20261219_140824_platform_ai_brochure from './20261219_140824_platform_ai_brochure';
import * as migration_20261219_142029_platform_phase6 from './20261219_142029_platform_phase6';
import * as migration_20261220_143027_market_dubai_pulse from './20261220_143027_market_dubai_pulse';
import * as migration_20261220_163449_market_names from './20261220_163449_market_names';
import * as migration_20261220_171242_dld_all_sections from './20261220_171242_dld_all_sections';
import * as migration_20261221_075737_dev_cover_smtp from './20261221_075737_dev_cover_smtp';
import * as migration_20261221_084757_member_follow from './20261221_084757_member_follow';
import * as migration_20261223_083454_chat_webhook from './20261223_083454_chat_webhook';
import * as migration_20261226_174633_team_brn from './20261226_174633_team_brn';
import * as migration_20261226_175400_mail_status from './20261226_175400_mail_status';
import * as migration_20261226_180000_drop_dld_brokers from './20261226_180000_drop_dld_brokers';
import * as migration_20261226_182157_brokers from './20261226_182157_brokers';
import * as migration_20261229_190000_office_hours from './20261229_190000_office_hours';
import * as migration_20261230_034640_chat_memory from './20261230_034640_chat_memory';
import * as migration_20261230_191615_team_cards from './20261230_191615_team_cards';
import * as migration_20261231_194530_deal_history_oauth from './20261231_194530_deal_history_oauth';
import * as migration_20270102_061822_unit_page_fields from './20270102_061822_unit_page_fields';
import * as migration_20270102_064732_unit_form_en from './20270102_064732_unit_form_en';
import * as migration_20270102_123528_forms_en from './20270102_123528_forms_en';
import * as migration_20270102_133709_seo_auto from './20270102_133709_seo_auto';

export const migrations = [
  {
    up: migration_20261130_072529_initial.up,
    down: migration_20261130_072529_initial.down,
    name: '20261130_072529_initial',
  },
  {
    up: migration_20261130_133720_staff_usernames.up,
    down: migration_20261130_133720_staff_usernames.down,
    name: '20261130_133720_staff_usernames',
  },
  {
    up: migration_20261219_133215_platform_phase1.up,
    down: migration_20261219_133215_platform_phase1.down,
    name: '20261219_133215_platform_phase1',
  },
  {
    up: migration_20261219_135100_platform_phase3.up,
    down: migration_20261219_135100_platform_phase3.down,
    name: '20261219_135100_platform_phase3',
  },
  {
    up: migration_20261219_135827_platform_phase4.up,
    down: migration_20261219_135827_platform_phase4.down,
    name: '20261219_135827_platform_phase4',
  },
  {
    up: migration_20261219_140446_platform_phase5.up,
    down: migration_20261219_140446_platform_phase5.down,
    name: '20261219_140446_platform_phase5',
  },
  {
    up: migration_20261219_140824_platform_ai_brochure.up,
    down: migration_20261219_140824_platform_ai_brochure.down,
    name: '20261219_140824_platform_ai_brochure',
  },
  {
    up: migration_20261219_142029_platform_phase6.up,
    down: migration_20261219_142029_platform_phase6.down,
    name: '20261219_142029_platform_phase6',
  },
  {
    up: migration_20261220_143027_market_dubai_pulse.up,
    down: migration_20261220_143027_market_dubai_pulse.down,
    name: '20261220_143027_market_dubai_pulse',
  },
  {
    up: migration_20261220_163449_market_names.up,
    down: migration_20261220_163449_market_names.down,
    name: '20261220_163449_market_names',
  },
  {
    up: migration_20261220_171242_dld_all_sections.up,
    down: migration_20261220_171242_dld_all_sections.down,
    name: '20261220_171242_dld_all_sections',
  },
  {
    up: migration_20261221_075737_dev_cover_smtp.up,
    down: migration_20261221_075737_dev_cover_smtp.down,
    name: '20261221_075737_dev_cover_smtp',
  },
  {
    up: migration_20261221_084757_member_follow.up,
    down: migration_20261221_084757_member_follow.down,
    name: '20261221_084757_member_follow',
  },
  {
    up: migration_20261223_083454_chat_webhook.up,
    down: migration_20261223_083454_chat_webhook.down,
    name: '20261223_083454_chat_webhook',
  },
  {
    up: migration_20261226_174633_team_brn.up,
    down: migration_20261226_174633_team_brn.down,
    name: '20261226_174633_team_brn',
  },
  {
    up: migration_20261226_175400_mail_status.up,
    down: migration_20261226_175400_mail_status.down,
    name: '20261226_175400_mail_status',
  },
  {
    up: migration_20261226_180000_drop_dld_brokers.up,
    down: migration_20261226_180000_drop_dld_brokers.down,
    name: '20261226_180000_drop_dld_brokers',
  },
  {
    up: migration_20261226_182157_brokers.up,
    down: migration_20261226_182157_brokers.down,
    name: '20261226_182157_brokers',
  },
  {
    up: migration_20261229_190000_office_hours.up,
    down: migration_20261229_190000_office_hours.down,
    name: '20261229_190000_office_hours',
  },
  {
    up: migration_20261230_034640_chat_memory.up,
    down: migration_20261230_034640_chat_memory.down,
    name: '20261230_034640_chat_memory',
  },
  {
    up: migration_20261230_191615_team_cards.up,
    down: migration_20261230_191615_team_cards.down,
    name: '20261230_191615_team_cards',
  },
  {
    up: migration_20261231_194530_deal_history_oauth.up,
    down: migration_20261231_194530_deal_history_oauth.down,
    name: '20261231_194530_deal_history_oauth',
  },
  {
    up: migration_20270102_061822_unit_page_fields.up,
    down: migration_20270102_061822_unit_page_fields.down,
    name: '20270102_061822_unit_page_fields',
  },
  {
    up: migration_20270102_064732_unit_form_en.up,
    down: migration_20270102_064732_unit_form_en.down,
    name: '20270102_064732_unit_form_en',
  },
  {
    up: migration_20270102_123528_forms_en.up,
    down: migration_20270102_123528_forms_en.down,
    name: '20270102_123528_forms_en',
  },
  {
    up: migration_20270102_133709_seo_auto.up,
    down: migration_20270102_133709_seo_auto.down,
    name: '20270102_133709_seo_auto'
  },
];
