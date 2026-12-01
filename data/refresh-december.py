"""Replay the December 2026 models from the saved monthly forecasting inputs."""
from pathlib import Path

import pandas as pd
from statsmodels.tsa.holtwinters import ExponentialSmoothing

inputs = pd.read_csv(Path(__file__).with_name("monthly-forecast-inputs.csv"))
# Preserve the original VW model vintage for comparison. Its April 2020 input
# is 574, while the reconciled dashboard reports zero VW sales that month.
for column in ["vw_group_sa_domestic_sales", "sa_market_domestic_sales"]:
    model = ExponentialSmoothing(
        inputs[column].to_numpy(dtype=float), trend="add", seasonal="mul",
        seasonal_periods=12, damped_trend=False, use_boxcox=True,
    )
    print(column, round(model.fit().forecast(1)[0]))
