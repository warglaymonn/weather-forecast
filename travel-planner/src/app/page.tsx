import TravelPlanChecker from "@/components/TravelPlanChecker";

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-sky-50 via-indigo-50 to-violet-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <header className="text-center mb-8">
          <div className="text-5xl mb-3">✈️</div>
          <h1 className="text-2xl font-bold text-indigo-900">旅行プラン天気チェッカー</h1>
          <p className="text-sm text-indigo-600 mt-1">
            旅行の日程・場所・プランを入力して、天気と相性を判定します
          </p>
        </header>
        <TravelPlanChecker />
      </div>
    </main>
  );
}
