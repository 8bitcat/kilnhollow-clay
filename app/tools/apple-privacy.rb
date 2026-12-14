# App Privacy för Kilnhollow: Clay & Kiln i App Store Connect (inget officiellt API – går via Carls Apple ID-session, samma väg som
# santa-surfer/app/tools/apple-privacy.rb). Skickar ALDRIG ett lösenord: är sessionen ute skriver skriptet
# SESSION_UTGANGEN och slutar – kör då apple-inloggning.ps1 -Tyst (en gång).
#   ruby app/tools/apple-privacy.rb [visa]     visar det som står i App Store Connect nu
#   ruby app/tools/apple-privacy.rb satt       ersätter med deklarationen nedan och publicerar
# Deklarationen (1.0, 2026-12-14): servern kilnclay.8bitcat.io sparar telefonens pushkod (Device ID) med språk och
# tidszon – bara för «byborna saknar dina krukor»-notisen (App Functionality), utan konto eller namn (inte kopplat),
# ingen spårning. Den anonyma statistiken (stats.8bitcat.io: slumpat installations-id + händelser) = Device ID +
# Product Interaction, Analytics, inte kopplad. Köpen sköts av Apple. Samma sak står på privacy.html.
require 'spaceship'

BUNDLE = 'io.eightbitcat.kilnclay'
DEKLARATION = [
  { 'category' => 'DEVICE_ID', 'purposes' => %w[ANALYTICS APP_FUNCTIONALITY], 'data_protections' => %w[DATA_NOT_LINKED_TO_YOU] },
  { 'category' => 'PRODUCT_INTERACTION', 'purposes' => %w[ANALYTICS], 'data_protections' => %w[DATA_NOT_LINKED_TO_YOU] },
].freeze

IDFIL = File.join(Dir.home, '.secrets', 'apple-id.txt')
abort('SESSION_UTGANGEN – ingen inloggning än: kör mobilfabriken/app/tools/apple-inloggning.ps1') unless File.exist?(IDFIL)
USER = File.read(IDFIL).strip
ENV['FASTLANE_PASSWORD'] = 'anvands-inte-sessionen-kontrolleras-forst'   # login() kräver ett värde; skickas bara om sessionen är giltig
PIXELCITY_BUNDLE = 'io.eightbitcat.pixelcity'   # för att välja rätt team (8bitcat)

def session_ok?
  c = Spaceship::TunesClient.new
  c.user = USER
  c.send(:load_session_from_file) && (c.send(:fetch_olympus_session) rescue false) ? true : false
rescue StandardError
  false
end

def logga_in
  abort('SESSION_UTGANGEN – kör mobilfabriken/app/tools/apple-inloggning.ps1 -Tyst, sedan igen') unless session_ok?
  Spaceship::Tunes.login(USER, ENV['FASTLANE_PASSWORD'])
  Spaceship::Tunes.client.teams.each do |t|
    id = t['providerId'] || t.dig('contentProvider', 'contentProviderId')
    Spaceship::Tunes.client.team_id = id
    Spaceship::ConnectAPI.login(USER, ENV['FASTLANE_PASSWORD'], use_portal: false, use_tunes: true, tunes_team_id: id, skip_select_team: true)
    return id if Spaceship::ConnectAPI::App.find(PIXELCITY_BUNDLE)
  end
  abort('hittar inget team med Pixelcity')
end

def visa(app)
  usages = Spaceship::ConnectAPI::AppDataUsage.all(app_id: app.id, includes: 'category,grouping,purpose,dataProtection', limit: 500)
  puts "App Privacy (#{usages.size} rader):"
  usages.map { |u| [u.category&.id, u.purpose&.id, u.data_protection&.id].compact.join(' · ') }.sort.each { |r| puts "  #{r}" }
  state = Spaceship::ConnectAPI::AppDataUsagesPublishState.get(app_id: app.id)
  puts "publicerad: #{state.published ? 'ja' : 'nej'}"
end

logga_in
app = Spaceship::ConnectAPI::App.find(BUNDLE) or abort("ingen app #{BUNDLE}")
case ARGV[0] || 'visa'
when 'visa'
  visa(app)
when 'satt'
  Spaceship::ConnectAPI::AppDataUsage.all(app_id: app.id, includes: 'category,grouping,purpose,dataProtection', limit: 500).each(&:delete!)
  DEKLARATION.each do |d|
    d['data_protections'].each do |skydd|
      d['purposes'].each do |purpose|
        Spaceship::ConnectAPI::AppDataUsage.create(app_id: app.id, app_data_usage_category_id: d['category'],
                                                   app_data_usage_protection_id: skydd, app_data_usage_purpose_id: purpose)
      end
    end
  end
  state = Spaceship::ConnectAPI::AppDataUsagesPublishState.get(app_id: app.id)
  state.publish! unless state.published
  visa(app)
else
  abort("okänt kommando #{ARGV[0]}")
end
